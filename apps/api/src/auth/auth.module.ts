import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TenantContextService } from '../common/context/tenant-context.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { RolesGuard } from './guards/roles.guard';
import { TenantContextGuard } from './guards/tenant-context.guard';
import { ManagerPinService } from './manager-pin.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    ManagerPinService,
    TenantContextService,
    JwtAuthGuard,
    TenantContextGuard,
    RolesGuard,
    PermissionsGuard,
  ],
  exports: [
    JwtModule,
    AuthService,
    ManagerPinService,
    TenantContextService,
    JwtAuthGuard,
    TenantContextGuard,
    RolesGuard,
    PermissionsGuard,
  ],
})
export class AuthModule {}
