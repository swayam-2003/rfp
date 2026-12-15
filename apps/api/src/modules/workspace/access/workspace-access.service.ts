import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { StudioPermissionService } from './studio-permission.service';
import {
  collectionWritePermission,
  type StudioRoleId,
} from './studio-permissions.catalog';

/** @deprecated Prefer StudioRoleId — kept for callers that still import WorkspaceRole. */
export type WorkspaceRole = StudioRoleId | 'leadership';

@Injectable()
export class WorkspaceAccessService {
  constructor(
    private readonly documents: DocumentRecordRepository,
    private readonly permissions: StudioPermissionService,
  ) {}

  async resolveRole(user: AuthUser): Promise<StudioRoleId> {
    return this.permissions.resolveStudioRole(user);
  }

  async assertCanWriteDocument(
    user: AuthUser,
    collectionPath: string,
    documentId: string,
  ): Promise<void> {
    if (collectionPath === 'audit' && documentId !== user.userId) {
      throw new ForbiddenException({
        code: 'permission_denied',
        message: 'You can only write your own audit entries.',
      });
    }
    const auditUserId = collectionPath.startsWith('audit/')
      ? collectionPath.split('/')[1]
      : null;
    if (auditUserId && auditUserId !== user.userId) {
      throw new ForbiddenException({
        code: 'permission_denied',
        message: 'You can only write your own audit entries.',
      });
    }

    const role = await this.permissions.resolveStudioRole(user);
    if (role === 'viewer') {
      throw new ForbiddenException({
        code: 'invalid_argument',
        message: 'You have view-only access.',
      });
    }

    const reqMatch = /^rfps\/([^/]+)\/reqs$/.exec(collectionPath);
    if (reqMatch) {
      const isAssignee = await this.isAssigneeForRequirement(
        user,
        reqMatch[1],
        documentId,
      );
      await this.permissions.assertCan(user, 'answer.edit', { isAssignee });
      return;
    }

    if (collectionPath === 'asks') {
      const canAssign = await this.permissions.can(user, 'assign');
      if (canAssign) return;
      const isAssignee = await this.isAssigneeOnAsk(user, documentId);
      if (isAssignee) return;
      throw new ForbiddenException({
        code: 'permission_denied',
        message: 'You cannot update this assignment.',
      });
    }

    const mapped = collectionWritePermission(collectionPath);
    if (mapped) {
      await this.permissions.assertCan(user, mapped);
      return;
    }

    if (collectionPath === 'access' && role !== 'admin') {
      throw new ForbiddenException({
        code: 'permission_denied',
        message: 'Only Admins can change roles and access.',
      });
    }
  }

  async isAssigneeForRequirement(
    user: AuthUser,
    rfpId: string,
    requirementId: string,
  ): Promise<boolean> {
    const req = await this.documents.getDocument(
      user.organizationId,
      `rfps/${rfpId}/reqs`,
      requirementId,
    );
    if (!req) return false;
    const askId = typeof req.askId === 'string' ? req.askId : '';
    if (!askId) return false;
    return this.isAssigneeOnAsk(user, askId);
  }

  async isAssigneeOnAsk(user: AuthUser, askId: string): Promise<boolean> {
    const ask = await this.documents.getDocument(
      user.organizationId,
      'asks',
      askId,
    );
    if (!ask || ask.status === 'cancelled') return false;
    const personId = String(ask.personId ?? '');
    if (!personId) return false;
    if (personId === user.userId) return true;
    const person = await this.documents.getDocument(
      user.organizationId,
      'team',
      personId,
    );
    if (person && String(person.userId ?? '') === user.userId) return true;
    const teamDocs = await this.documents.listDocuments(
      user.organizationId,
      'team',
    );
    return teamDocs.some(
      (row) =>
        row.id === personId &&
        String(row.data?.userId ?? '') === user.userId,
    );
  }
}
