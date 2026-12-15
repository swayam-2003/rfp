import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser } from '../../../common/types/auth-user';
import { STUDIO_PERMISSION_KEY } from './studio-permission.decorator';
import { StudioPermissionService } from './studio-permission.service';
import type { StudioPermissionId } from './studio-permissions.catalog';

@Injectable()
export class StudioPermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissions: StudioPermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<
      StudioPermissionId | undefined
    >(STUDIO_PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    if (!permission) return true;
    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;
    if (!user) return false;
    await this.permissions.assertCan(user, permission);
    return true;
  }
}
