import { SetMetadata } from '@nestjs/common';
import type { StudioPermissionId } from './studio-permissions.catalog';

export const STUDIO_PERMISSION_KEY = 'studio_permission';

export const RequireStudioPermission = (permission: StudioPermissionId) =>
  SetMetadata(STUDIO_PERMISSION_KEY, permission);
