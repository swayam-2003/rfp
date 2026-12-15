import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { StudioPermissionService } from '../access/studio-permission.service';
import { generateEntityId } from '../core/entity-id.generator';
import {
  WorkspaceCollections,
  requirementsCollectionPath,
} from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';
import { TeamDirectoryService } from '../users/team-directory.service';
import { CreateSmeAskDto } from './dto/create-sme-ask.dto';

@Injectable()
export class SmeAssignmentService {
  constructor(
    private readonly store: DocumentStoreService,
    private readonly permissions: StudioPermissionService,
    private readonly team: TeamDirectoryService,
  ) {}

  listOpenAsks(user: AuthUser) {
    return this.store.listCollection(user, WorkspaceCollections.asks);
  }

  async listMine(user: AuthUser) {
    const linked = await this.team.findLinkedPersonId(
      user.organizationId,
      user.userId,
    );
    const all = await this.store.listCollection(
      user,
      WorkspaceCollections.asks,
    );
    return all.filter((row) => {
      const data = row.data ?? {};
      const personId = String(data.personId ?? '');
      if (personId === user.userId) return true;
      if (linked && personId === linked) return true;
      return false;
    });
  }

  async createSmeAsk(user: AuthUser, dto: CreateSmeAskDto) {
    await this.permissions.assertCan(user, 'assign');
    const requirement = await this.store.readDocument(
      user,
      requirementsCollectionPath(dto.rfpId),
      dto.requirementId,
    );
    const row = requirement.data ?? {};
    const rfp = await this.store.readDocument(
      user,
      WorkspaceCollections.rfps,
      dto.rfpId,
    );
    const askId = generateEntityId();
    await this.store.writeDocument(
      user,
      'set',
      WorkspaceCollections.asks,
      askId,
      {
        rfpId: dto.rfpId,
        reqId: dto.requirementId,
        ref: row.ref ?? '',
        q: row.text ?? '',
        buyer: rfp.data?.buyer ?? '',
        personId: dto.personId ?? '',
        due: dto.due ?? '',
        note: dto.note ?? '',
        by: user.userId,
        at: Date.now(),
        status: 'open',
      },
    );
    await this.store.writeDocument(
      user,
      'update',
      requirementsCollectionPath(dto.rfpId),
      dto.requirementId,
      { askId },
    );
    return { id: askId };
  }

  async patchAsk(
    user: AuthUser,
    askId: string,
    patch: { status?: string; note?: string },
  ) {
    const ask = await this.store.readDocument(
      user,
      WorkspaceCollections.asks,
      askId,
    );
    if (!ask.exists) throw new NotFoundException('Assignment not found');
    const data = ask.data ?? {};
    const personId = String(data.personId ?? '');
    const linked = await this.team.findLinkedPersonId(
      user.organizationId,
      user.userId,
    );
    const isAssignee =
      personId === user.userId || (linked !== undefined && personId === linked);
    const isAdmin = (await this.permissions.resolveStudioRole(user)) === 'admin';
    if (!isAssignee && !isAdmin) {
      const canAssign = await this.permissions.can(user, 'assign');
      if (!canAssign) {
        throw new ForbiddenException('You cannot update this assignment');
      }
    }
    await this.store.writeDocument(
      user,
      'update',
      WorkspaceCollections.asks,
      askId,
      {
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.note !== undefined ? { note: patch.note } : {}),
        updatedAt: Date.now(),
      },
    );
    return { ok: true };
  }
}
