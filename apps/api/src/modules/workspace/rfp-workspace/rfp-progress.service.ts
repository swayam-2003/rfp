import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { calculateRfpProgress } from '../core/rfp-progress.calculator';
import { WorkspaceCollections, requirementsCollectionPath } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';

@Injectable()
export class RfpProgressService {
  constructor(private readonly store: DocumentStoreService) {}

  async refreshRfpProgress(user: AuthUser, rfpId: string): Promise<void> {
    const rows = await this.store.listCollection(
      user,
      requirementsCollectionPath(rfpId),
    );
    const summary = calculateRfpProgress(
      rows.map((r) => r.data as { status?: string; answer?: string; compliance?: string; confidence?: string }),
    );
    await this.store.writeDocument(user, 'update', WorkspaceCollections.rfps, rfpId, {
      stats: {
        total: summary.total,
        approved: summary.approved,
        drafted: summary.drafted,
        needs: summary.needs,
      },
    });
  }
}