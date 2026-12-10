import { ForbiddenException, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthUser } from '../../../common/types/auth-user';
import { DocumentRecordRepository } from '../document-store/document-record.repository';

export type WorkspaceRole = 'admin' | 'po' | 'viewer' | 'leadership';

@Injectable()
export class WorkspaceAccessService {
  constructor(private readonly documents: DocumentRecordRepository) {}

  async resolveRole(user: AuthUser): Promise<WorkspaceRole> {
    if (user.role === Role.ADMIN) return 'admin';
    if (user.role === Role.VIEWER) return 'viewer';
    const config = await this.documents.getDocument(
      user.organizationId,
      'access',
      'config',
    );
    const members = (config?.members ?? {}) as Record<string, string>;
    const fromConfig = members[user.userId];
    if (fromConfig === 'admin') return 'admin';
    if (fromConfig === 'viewer') return 'viewer';
    if (fromConfig === 'leadership') return 'leadership';
    const fallback = String(config?.defaultRole ?? 'po');
    if (fallback === 'admin') return 'admin';
    if (fallback === 'viewer') return 'viewer';
    if (fallback === 'leadership') return 'leadership';
    return 'po';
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
    const role = await this.resolveRole(user);
    if (role === 'viewer') {
      throw new ForbiddenException({
        code: 'invalid_argument',
        message: 'You have view-only access.',
      });
    }
    if (collectionPath === 'access' && role !== 'admin') {
      throw new ForbiddenException({
        code: 'permission_denied',
        message: 'Only Admins can change roles and access.',
      });
    }
  }
}