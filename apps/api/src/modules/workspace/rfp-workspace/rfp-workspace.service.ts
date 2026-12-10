import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { calculateRfpProgress } from '../core/rfp-progress.calculator';
import { generateEntityId, requirementDocumentId } from '../core/entity-id.generator';
import { WorkspaceCollections, requirementsCollectionPath } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';
import { KnowledgeCaptureService } from './knowledge-capture.service';
import { RfpProgressService } from './rfp-progress.service';

export type CreateRfpPayload = {
  card: Record<string, unknown>;
  deal?: Record<string, unknown>;
  sourceFile?: string;
  requirements: Array<{
    ref?: string;
    section?: string;
    text: string;
    mandatory?: boolean;
    row?: number;
    sheet?: string;
  }>;
};

@Injectable()
export class RfpWorkspaceService {
  constructor(
    private readonly store: DocumentStoreService,
    private readonly progress: RfpProgressService,
    private readonly knowledge: KnowledgeCaptureService,
  ) {}

  listRfps(user: AuthUser) {
    return this.store.listCollection(user, WorkspaceCollections.rfps);
  }

  async getRfpById(user: AuthUser, rfpId: string) {
    const doc = await this.store.readDocument(user, WorkspaceCollections.rfps, rfpId);
    if (!doc.exists) throw new NotFoundException('RFP not found');
    return {
      id: rfpId,
      ...(doc.data ?? {}),
    } as { id: string; buyer?: string } & Record<string, unknown>;
  }

  listRequirements(user: AuthUser, rfpId: string) {
    return this.store.listCollection(user, requirementsCollectionPath(rfpId));
  }

  async patchRfp(user: AuthUser, rfpId: string, patch: Record<string, unknown>) {
    await this.store.writeDocument(user, 'update', WorkspaceCollections.rfps, rfpId, {
      ...patch,
      updatedAt: Date.now(),
    });
    return this.getRfpById(user, rfpId);
  }

  async patchRequirement(
    user: AuthUser,
    rfpId: string,
    requirementId: string,
    patch: Record<string, unknown>,
  ) {
    await this.store.writeDocument(
      user,
      'update',
      requirementsCollectionPath(rfpId),
      requirementId,
      patch,
    );
    if (patch.status === 'approved') {
      await this.knowledge.captureApprovedAnswer(user, rfpId, requirementId, patch);
    }
    await this.progress.refreshRfpProgress(user, rfpId);
    return { ok: true };
  }

  async createRfpFromRequirements(user: AuthUser, input: CreateRfpPayload) {
    const rfpId = generateEntityId();
    const summary = calculateRfpProgress(
      input.requirements.map(() => ({ status: 'new', answer: '' })),
    );
    const header = {
      ...input.card,
      deal: input.deal ?? {},
      stage: 'Qualify',
      ownerId: user.userId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      sourceFile: input.sourceFile ?? 'upload',
      stats: {
        total: summary.total,
        approved: 0,
        drafted: 0,
        needs: summary.total,
      },
      pricing: { items: [], gst: 18, discLimit: 15 },
      eligibility: [],
      checklist: [],
    };
    await this.store.writeDocument(user, 'set', WorkspaceCollections.rfps, rfpId, header);
    await Promise.all(
      input.requirements.map((row, index) =>
        this.store.writeDocument(
          user,
          'set',
          requirementsCollectionPath(rfpId),
          requirementDocumentId(index),
          {
            n: index + 1,
            ref: row.ref ?? '',
            section: row.section ?? '',
            text: String(row.text).slice(0, 6000),
            mandatory: Boolean(row.mandatory),
            row: row.row ?? null,
            sheet: row.sheet ?? '',
            answer: '',
            compliance: '',
            confidence: '',
            status: 'new',
          },
        ),
      ),
    );
    return { id: rfpId, ...header };
  }
}