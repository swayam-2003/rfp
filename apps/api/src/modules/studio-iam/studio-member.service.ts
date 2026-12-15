import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../common/types/auth-user';
import { UsersService } from '../users/users.service';
import { AccessConfigService } from '../workspace/access/access-config.service';
import type { StudioRoleId } from '../workspace/access/studio-permissions.catalog';
import { TeamDirectoryService } from '../workspace/users/team-directory.service';

/**
 * Assign / revoke studio roles. People roster stays in sync with members
 * (Copy: adding someone for roles also adds them for assignments).
 */
@Injectable()
export class StudioMemberService {
  constructor(
    private readonly access: AccessConfigService,
    private readonly people: TeamDirectoryService,
    private readonly users: UsersService,
  ) {}

  assignRole(actor: AuthUser, userId: string, role: StudioRoleId) {
    return this.access.patch(actor, { members: { [userId]: role } });
  }

  revokeRole(actor: AuthUser, userId: string) {
    return this.access.patch(actor, { members: { [userId]: null } });
  }

  async ensureContact(
    actor: AuthUser,
    userId: string,
    contact?: { department?: string; module?: string },
  ) {
    const orgUsers = await this.users.list(actor.organizationId);
    const target = orgUsers.find((u) => u.id === userId);
    if (!target) return null;
    const personId = await this.people.linkOrCreatePerson(
      actor.organizationId,
      actor.userId,
      {
        userId: target.id,
        name: target.name,
        email: target.email,
        department: contact?.department,
        module: contact?.module,
      },
    );
    if (contact && (contact.department || contact.module)) {
      return this.people.update(actor, personId, {
        department: contact.department ?? '',
        module: contact.module ?? '',
      });
    }
    return this.people.get(actor, personId);
  }
}
