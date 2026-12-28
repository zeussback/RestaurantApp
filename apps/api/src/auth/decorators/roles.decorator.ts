import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@cesme/shared';
import { ROLES_METADATA_KEY } from '../auth.constants';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_METADATA_KEY, roles);
