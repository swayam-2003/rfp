import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { UsersService } from '../../users/users.service';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { TeamDirectoryService } from '../users/team-directory.service';
import { StudioPermissionService } from './studio-permission.service';
import {
  DEFAULT_MATRIX,
  STUDIO_PERMS,
  STUDIO_ROLES,
  type AccessConfigData,
  type MgmtMode,
  type StudioPermissionId,
  type StudioRoleId,
  type TeamMode,
  isMatrixCellLocked,
  isStudioPermissionId,
  isStudioRoleId,
} from './studio-permissions.catalog';

@Injectable()
export class AccessConfigService {
  constructor(
    private readonly documents: DocumentRecordRepository,
    private readonly permissions: StudioPermissionService,
    private readonly people: TeamDirectoryService,
    private readonly users: UsersService,
  ) {}

  async getRaw(organizationId: string): Promise<AccessConfigData> {
    return this.permissions.loadAccessConfig(organizationId);
  }

  async getForUi(user: AuthUser) {
    const config = await this.getRaw(user.organizationId);
    const studioRole = await this.permissions.resolveStudioRole(user);
    return {
      catalog: {
        roles: STUDIO_ROLES,
        permissions: STUDIO_PERMS,
        defaultMatrix: DEFAULT_MATRIX,
      },
      config: this.normalizeConfig(config),
      viewerRole: studioRole,
      canEdit: studioRole === 'admin',
    };
  }

  normalizeConfig(config: AccessConfigData): Required<
    Pick<
      AccessConfigData,
      | 'defaultRole'
      | 'members'
      | 'matrix'
      | 'mgmtMode'
      | 'teamMode'
      | 'certDays'
      | 'ownerUserId'
    >
  > {
    const matrix: AccessConfigData['matrix'] = {};
    for (const role of ['bid', 'sales', 'po', 'mgmt', 'viewer'] as const) {
      matrix[role] = {
        ...(DEFAULT_MATRIX[role] ?? {}),
        ...(config.matrix?.[role] ?? {}),
      };
      for (const perm of Object.keys(matrix[role] ?? {}) as StudioPermissionId[]) {
        if (isMatrixCellLocked(role, perm)) {
          if (role === 'sales' && (perm === 'gaps.view' || perm === 'gaps.edit')) {
            matrix[role]![perm] = false;
          }
          if (perm === 'pricing.approve' && role !== 'sales') {
            matrix[role]![perm] = false;
          }
          if (perm === 'settings.manage') {
            matrix[role]![perm] = false;
          }
        }
      }
    }
    return {
      defaultRole:
        config.defaultRole && isStudioRoleId(config.defaultRole)
          ? config.defaultRole === 'admin'
            ? 'po'
            : config.defaultRole
          : 'po',
      members: { ...(config.members ?? {}) },
      matrix,
      mgmtMode: (config.mgmtMode as MgmtMode) || 'both',
      teamMode: (config.teamMode as TeamMode) || 'lead',
      certDays: Array.isArray(config.certDays)
        ? config.certDays.filter((n) => typeof n === 'number')
        : [90, 30, 7],
      ownerUserId: config.ownerUserId ?? '',
    };
  }

  async patch(user: AuthUser, patch: Record<string, unknown>) {
    await this.permissions.assertCan(
      user,
      'settings.manage',
      undefined,
      'Only Admins can change roles and access.',
    );
    const current = this.normalizeConfig(
      await this.getRaw(user.organizationId),
    );
    const next: AccessConfigData = { ...current };
    let membersTouched: Record<string, string | null> | null = null;

    if (patch.defaultRole !== undefined) {
      const role = String(patch.defaultRole);
      if (!isStudioRoleId(role) || role === 'admin') {
        throw new BadRequestException('Invalid defaultRole');
      }
      next.defaultRole = role;
    }
    if (patch.mgmtMode !== undefined) {
      const mode = String(patch.mgmtMode);
      if (!['read', 'edit', 'both'].includes(mode)) {
        throw new BadRequestException('Invalid mgmtMode');
      }
      next.mgmtMode = mode as MgmtMode;
    }
    if (patch.teamMode !== undefined) {
      const mode = String(patch.teamMode);
      if (!['lead', 'all'].includes(mode)) {
        throw new BadRequestException('Invalid teamMode');
      }
      next.teamMode = mode as TeamMode;
    }
    if (patch.certDays !== undefined) {
      if (!Array.isArray(patch.certDays)) {
        throw new BadRequestException('certDays must be an array');
      }
      next.certDays = patch.certDays
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n > 0);
    }
    if (patch.members !== undefined) {
      if (!patch.members || typeof patch.members !== 'object') {
        throw new BadRequestException('members must be an object');
      }
      membersTouched = patch.members as Record<string, string | null>;
      const members: Record<string, StudioRoleId> = {
        ...(current.members ?? {}),
      };
      for (const [userId, roleRaw] of Object.entries(membersTouched)) {
        if (roleRaw === null) {
          if (current.ownerUserId && userId === current.ownerUserId) {
            throw new ForbiddenException('Cannot revoke the studio owner');
          }
          delete members[userId];
          continue;
        }
        const role = String(roleRaw);
        if (!isStudioRoleId(role)) {
          throw new BadRequestException(`Invalid role for ${userId}`);
        }
        if (current.ownerUserId && userId === current.ownerUserId) {
          members[userId] = 'admin';
          continue;
        }
        if (role === 'admin') {
          throw new BadRequestException(
            'Only the studio owner can hold the Admin role',
          );
        }
        members[userId] = role;
      }
      next.members = members;
    }
    if (patch.matrix !== undefined) {
      if (!patch.matrix || typeof patch.matrix !== 'object') {
        throw new BadRequestException('matrix must be an object');
      }
      const matrix = { ...(current.matrix ?? {}) };
      for (const [roleRaw, perms] of Object.entries(
        patch.matrix as Record<string, Record<string, boolean>>,
      )) {
        if (!isStudioRoleId(roleRaw) || roleRaw === 'admin') continue;
        const row = { ...(matrix[roleRaw] ?? {}) };
        for (const [permRaw, value] of Object.entries(perms ?? {})) {
          if (!isStudioPermissionId(permRaw)) continue;
          if (isMatrixCellLocked(roleRaw, permRaw)) continue;
          row[permRaw] = Boolean(value);
        }
        matrix[roleRaw] = row;
      }
      next.matrix = matrix;
    }
    if (patch.ownerUserId !== undefined && !current.ownerUserId) {
      next.ownerUserId = String(patch.ownerUserId);
    }

    await this.documents.setDocument(
      user.organizationId,
      'access',
      'config',
      next,
      user.userId,
    );

    if (membersTouched) {
      await this.syncPeopleForAssignedMembers(user, membersTouched);
    }

    return this.getForUi(user);
  }

  private async syncPeopleForAssignedMembers(
    actor: AuthUser,
    members: Record<string, string | null>,
  ) {
    const orgUsers = await this.users.list(actor.organizationId);
    const byId = new Map(orgUsers.map((u) => [u.id, u]));
    for (const [userId, role] of Object.entries(members)) {
      if (role === null) continue;
      const u = byId.get(userId);
      if (!u) continue;
      await this.people.linkOrCreatePerson(actor.organizationId, actor.userId, {
        userId: u.id,
        name: u.name,
        email: u.email,
      });
    }
  }
}
