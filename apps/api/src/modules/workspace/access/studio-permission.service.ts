import { ForbiddenException, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthUser } from '../../../common/types/auth-user';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import {
  DEFAULT_MATRIX,
  MGMT_READ_PERMS,
  STUDIO_PERMISSION_IDS,
  type AccessConfigData,
  type MgmtMode,
  type StudioPermissionId,
  type StudioRoleId,
  isStudioRoleId,
  roleLabel,
} from './studio-permissions.catalog';

export type PermissionContext = {
  /** When true, allow answer.edit / answer.approve-style patches for assignees. */
  isAssignee?: boolean;
};

@Injectable()
export class StudioPermissionService {
  constructor(private readonly documents: DocumentRecordRepository) {}

  async loadAccessConfig(
    organizationId: string,
  ): Promise<AccessConfigData> {
    const raw = await this.documents.getDocument(
      organizationId,
      'access',
      'config',
    );
    return (raw ?? {}) as AccessConfigData;
  }

  async resolveStudioRole(user: AuthUser): Promise<StudioRoleId> {
    if (user.role === Role.ADMIN) return 'admin';
    const config = await this.loadAccessConfig(user.organizationId);
    if (config.ownerUserId && config.ownerUserId === user.userId) {
      return 'admin';
    }
    const members = config.members ?? {};
    const fromMembers = members[user.userId];
    if (fromMembers && isStudioRoleId(fromMembers)) return fromMembers;
    if (user.role === Role.VIEWER) return 'viewer';
    const fallback = String(config.defaultRole ?? 'po');
    if (isStudioRoleId(fallback) && fallback !== 'admin') return fallback;
    return 'po';
  }

  async can(
    user: AuthUser,
    perm: StudioPermissionId,
    context?: PermissionContext,
  ): Promise<boolean> {
    if (
      context?.isAssignee &&
      (perm === 'answer.edit' || perm === 'answer.draft')
    ) {
      return true;
    }
    const role = await this.resolveStudioRole(user);
    if (role === 'admin') return true;
    if (role === 'viewer') return false;
    if (perm === 'pricing.approve' && role !== 'sales') return false;
    if (role === 'sales' && (perm === 'gaps.view' || perm === 'gaps.edit')) {
      return false;
    }
    if (perm === 'gaps.edit') {
      const canView = await this.can(user, 'gaps.view', context);
      if (!canView) return false;
    }
    if (role === 'mgmt') {
      const config = await this.loadAccessConfig(user.organizationId);
      const mode: MgmtMode = config.mgmtMode ?? 'both';
      const isRead = MGMT_READ_PERMS.includes(perm);
      if (mode === 'read' && !isRead) return false;
      if (mode === 'edit' && isRead) return false;
    }
    const config = await this.loadAccessConfig(user.organizationId);
    const matrixRole =
      (config.matrix?.[role] as
        | Partial<Record<StudioPermissionId, boolean>>
        | undefined) ?? {};
    const defaults = DEFAULT_MATRIX[role] ?? {};
    if (perm in matrixRole) return Boolean(matrixRole[perm]);
    return Boolean(defaults[perm]);
  }

  async assertCan(
    user: AuthUser,
    perm: StudioPermissionId,
    context?: PermissionContext,
    message?: string,
  ): Promise<void> {
    const ok = await this.can(user, perm, context);
    if (!ok) {
      throw new ForbiddenException({
        code: 'permission_denied',
        message:
          message ??
          'You do not have access to this. Ask an Admin if you need it.',
      });
    }
  }

  async listEffectivePermissions(
    user: AuthUser,
  ): Promise<Record<StudioPermissionId, boolean>> {
    const out = {} as Record<StudioPermissionId, boolean>;
    for (const perm of STUDIO_PERMISSION_IDS) {
      out[perm] = await this.can(user, perm);
    }
    return out;
  }

  async describeSession(user: AuthUser) {
    const studioRole = await this.resolveStudioRole(user);
    const config = await this.loadAccessConfig(user.organizationId);
    const permissions = await this.listEffectivePermissions(user);
    return {
      studioRole,
      roleLabel: roleLabel(studioRole),
      isAdmin: studioRole === 'admin',
      mgmtMode: config.mgmtMode ?? 'both',
      permissions,
      canManageSettings: permissions['settings.manage'],
    };
  }
}
