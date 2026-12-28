import { Controller, Get, HttpStatus, Param, Res } from '@nestjs/common';
import {
  ERROR_CODES,
  type HealthCheckResponseDto,
  type SystemTimeResponseDto,
  type TenantSummaryDto,
  resolveSafeBrandAccent,
  tenantSlugSchema,
} from '@cesme/shared';
import type { Response } from 'express';
import { ApiException } from '../common/errors/api-exception';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';

@Controller()
export class SystemController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get('health')
  async health(@Res({ passthrough: true }) response: Response): Promise<HealthCheckResponseDto> {
    const [pgOk, redisOk] = await Promise.all([
      this.prisma.ping(),
      this.redis.ping(),
    ]);

    const healthy = pgOk && redisOk;
    response.status(healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);

    return {
      status: healthy ? 'ok' : 'degraded',
      checks: {
        postgres: pgOk ? 'up' : 'down',
        redis: redisOk ? 'up' : 'down',
      },
      timestamp: new Date().toISOString(),
    };
  }

  @Get('system/time')
  systemTime(): SystemTimeResponseDto {
    return {
      server_epoch_ms: Date.now(),
    };
  }

  @Get('public/tenants/:slug')
  async publicTenant(@Param('slug') rawSlug: string): Promise<TenantSummaryDto> {
    const parsed = tenantSlugSchema.safeParse(rawSlug);
    if (!parsed.success) {
      throw new ApiException(ERROR_CODES.TENANT_NOT_FOUND, HttpStatus.NOT_FOUND);
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: parsed.data },
      select: {
        id: true,
        slug: true,
        shortCode: true,
        name: true,
        brandAccentHex: true,
        logoUrl: true,
        isActive: true,
      },
    });

    if (!tenant) {
      throw new ApiException(ERROR_CODES.TENANT_NOT_FOUND, HttpStatus.NOT_FOUND);
    }
    if (!tenant.isActive) {
      throw new ApiException(ERROR_CODES.TENANT_INACTIVE, HttpStatus.FORBIDDEN);
    }

    return {
      id: tenant.id,
      slug: tenant.slug,
      shortCode: tenant.shortCode,
      name: tenant.name,
      brandAccentHex: resolveSafeBrandAccent(tenant.brandAccentHex),
      logoUrl: tenant.logoUrl,
    };
  }
}
