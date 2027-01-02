import { SetMetadata } from '@nestjs/common';
import type { PermissionKey } from '@cesme/shared';
import { PERMISSIONS_METADATA_KEY } from '../auth.constants';

export const RequirePermissions = (...permissions: PermissionKey[]) =>
  SetMetadata(PERMISSIONS_METADATA_KEY, permissions);
