import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthMeResponseDto,
  type AuthResponseDto,
  type LoginInput,
  type ManagerPinVerificationDto,
  type PinSwitchInput,
  type RefreshTokenInput,
  type VerifyManagerPinInput,
  loginSchema,
  pinSwitchSchema,
  refreshTokenSchema,
  verifyManagerPinSchema,
} from '@cesme/shared';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedPrincipal } from '../common/types/request.types';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { TenantContextGuard } from './guards/tenant-context.guard';
import { ManagerPinService } from './manager-pin.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly managerPinService: ManagerPinService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
  ): Promise<AuthResponseDto> {
    return this.authService.login(body);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: RefreshTokenInput,
  ): Promise<AuthResponseDto> {
    return this.authService.refresh(body);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, TenantContextGuard)
  logout(@CurrentUser() user: AuthenticatedPrincipal): Promise<{ loggedOut: true }> {
    return this.authService.logout(user);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, TenantContextGuard)
  me(@CurrentUser() user: AuthenticatedPrincipal): Promise<AuthMeResponseDto> {
    return this.authService.me(user);
  }

  @Post('pin-switch')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, TenantContextGuard)
  pinSwitch(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body(new ZodValidationPipe(pinSwitchSchema)) body: PinSwitchInput,
  ): Promise<AuthResponseDto> {
    return this.authService.pinSwitch(user, body);
  }

  @Post('verify-manager-pin')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, TenantContextGuard)
  verifyManagerPin(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body(new ZodValidationPipe(verifyManagerPinSchema)) body: VerifyManagerPinInput,
  ): Promise<ManagerPinVerificationDto> {
    return this.managerPinService.verifyManagerPin(
      user.tenantId,
      user.branchId,
      body.pin,
      {
        actorUserId: user.userId,
        managerUserId: body.managerUserId,
        reason: body.reason,
        action: body.action,
      },
    );
  }
}
