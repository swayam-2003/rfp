import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { WorkspaceCollections, requirementsCollectionPath } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';

@Injectable()
export class KnowledgeCaptureService {
  constructor(private readonly store: DocumentStoreService) {}

  async captureApprovedAnswer(
    user: AuthUser,
    rfpId: string,
    requirementId: string,
    patch: Record<string, unknown>,
  ): Promise<void> {
    const requirement = await this.store.readDocument(
      user,
      requirementsCollectionPath(rfpId),
      requirementId,
    );
    const row = requirement.data ?? {};
    const entryId = `${rfpId}-${requirementId}`;
    await this.store.writeDocument(
      user,
      'set',
      WorkspaceCollections.library,
      entryId,
      {
        rfpId,
        reqId: requirementId,
        ref: row.ref ?? '',
        q: row.text ?? '',
        a: patch.answer ?? row.answer ?? '',
        section: row.section ?? '',
        capturedAt: Date.now(),
      },
    );
  }
}