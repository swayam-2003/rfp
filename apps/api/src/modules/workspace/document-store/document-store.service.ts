import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { WorkspaceAccessService } from '../access/workspace-access.service';
import { assertCollectionPath } from '../core/collection-path.validator';
import { DocumentChangedEvent } from '../core/document-change.events';
import { DocumentRecordRepository } from './document-record.repository';
import { DocumentSyncService } from './document-sync.service';

@Injectable()
export class DocumentStoreService {
  constructor(
    private readonly repository: DocumentRecordRepository,
    private readonly access: WorkspaceAccessService,
    private readonly sync: DocumentSyncService,
  ) {}

  listCollection(user: AuthUser, collectionPath: string) {
    return this.repository.listDocuments(
      user.organizationId,
      assertCollectionPath(collectionPath),
    );
  }

  async readDocument(user: AuthUser, collectionPath: string, documentId: string) {
    const path = assertCollectionPath(collectionPath);
    const data = await this.repository.getDocument(
      user.organizationId,
      path,
      documentId,
    );
    return { exists: data !== null, data };
  }

  async writeDocument(
    user: AuthUser,
    op: 'set' | 'update' | 'delete',
    collectionPath: string,
    documentId: string,
    data?: Record<string, unknown>,
  ) {
    const path = assertCollectionPath(collectionPath);
    await this.access.assertCanWriteDocument(user, path, documentId);
    if (op === 'set') {
      await this.repository.setDocument(
        user.organizationId,
        path,
        documentId,
        data ?? {},
        user.userId,
      );
    } else if (op === 'update') {
      await this.repository.patchDocument(
        user.organizationId,
        path,
        documentId,
        data ?? {},
        user.userId,
      );
    } else {
      await this.repository.deleteDocument(
        user.organizationId,
        path,
        documentId,
        user.userId,
      );
    }
    const change: DocumentChangedEvent = {
      organizationId: user.organizationId,
      collectionPath: path,
      documentId,
      userId: user.userId,
    };
    this.sync.notifyListeners(change);
    return { ok: true };
  }
}