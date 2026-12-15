import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { StudioPermissionService } from '../access/studio-permission.service';
import { WorkspaceAccessService } from '../access/workspace-access.service';
import { calculateRfpProgress } from '../core/rfp-progress.calculator';
import { generateEntityId, requirementDocumentId } from '../core/entity-id.generator';
import {
  WorkspaceCollections,
  requirementsCollectionPath,
  rfpFilesCollectionPath,
} from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';
import { KnowledgeCaptureService } from './knowledge-capture.service';
import { RfpProgressService } from './rfp-progress.service';
import { isMeaningfulBidderAnswer } from '../core/vendor-answer.util';

const WRITE_BATCH_SIZE = 24;

async function runInBatches<T>(
  items: T[],
  batchSize: number,
  run: (item: T, index: number) => Promise<void>,
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    await Promise.all(slice.map((item, j) => run(item, i + j)));
  }
}

export type CreateRfpPayload = {
  card: Record<string, unknown>;
  deal?: Record<string, unknown>;
  sourceFile?: string;
  requirements: Array<{
    ref?: string;
    section?: string;
    text: string;
    type?: string;
    mandatory?: boolean;
    row?: number;
    sheet?: string;
    answer?: string;
    compliance?: string;
  }>;
  /** Pre-parsed Answer library Q/A pairs from the upload (AI). */
  libraryPairs?: Array<{
    q: string;
    a: string;
    tags?: string[];
    section?: string;
  }>;
};

@Injectable()
export class RfpWorkspaceService {
  constructor(
    private readonly store: DocumentStoreService,
    private readonly progress: RfpProgressService,
    private readonly knowledge: KnowledgeCaptureService,
    private readonly permissions: StudioPermissionService,
    private readonly access: WorkspaceAccessService,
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
    await this.permissions.assertCan(user, 'rfp.manage');
    await this.store.writeDocument(user, 'update', WorkspaceCollections.rfps, rfpId, {
      ...patch,
      updatedAt: Date.now(),
    });
    return this.getRfpById(user, rfpId);
  }

  async deleteRfp(user: AuthUser, rfpId: string) {
    await this.permissions.assertCan(user, 'rfp.manage');
    const doc = await this.store.readDocument(user, WorkspaceCollections.rfps, rfpId);
    if (!doc.exists) throw new NotFoundException('RFP not found');
    const nestedPaths = [
      requirementsCollectionPath(rfpId),
      rfpFilesCollectionPath(rfpId),
    ];
    for (const path of nestedPaths) {
      const rows = await this.store.listCollection(user, path);
      await runInBatches(rows, WRITE_BATCH_SIZE, async (row) => {
        await this.store.writeDocument(user, 'delete', path, row.id);
      });
    }
    await this.store.writeDocument(user, 'delete', WorkspaceCollections.rfps, rfpId);
    return { ok: true, id: rfpId };
  }

  async patchRequirement(
    user: AuthUser,
    rfpId: string,
    requirementId: string,
    patch: Record<string, unknown>,
  ) {
    const isAssignee = await this.access.isAssigneeForRequirement(
      user,
      rfpId,
      requirementId,
    );
    if (patch.status === 'approved') {
      await this.permissions.assertCan(user, 'answer.approve', { isAssignee });
    } else {
      await this.permissions.assertCan(user, 'answer.edit', { isAssignee });
    }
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
    await this.permissions.assertCan(user, 'rfp.create');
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
    await runInBatches(input.requirements, WRITE_BATCH_SIZE, async (row, index) => {
      const answer = String(row.answer ?? '').trim();
      const compliance = String(row.compliance ?? '').trim();
      const hasAnswer = isMeaningfulBidderAnswer(answer);
      const status = hasAnswer ? 'draft' : 'new';
      const reqId = requirementDocumentId(index);
      await this.store.writeDocument(
        user,
        'set',
        requirementsCollectionPath(rfpId),
        reqId,
        {
          n: index + 1,
          ref: row.ref ?? '',
          section: row.section ?? '',
          text: String(row.text).slice(0, 6000),
          type: String(row.type ?? '').slice(0, 40),
          mandatory: Boolean(row.mandatory),
          row: row.row ?? null,
          sheet: row.sheet ?? '',
          answer: hasAnswer ? answer.slice(0, 4000) : '',
          compliance,
          confidence: '',
          status,
        },
      );
      if (hasAnswer) {
        await this.knowledge.upsertLibraryPair(user, {
          id: `${rfpId}-${reqId}`,
          q: String(row.text).slice(0, 1500),
          a: answer.slice(0, 4000),
          tags: [
            String(input.card.segment ?? ''),
            String(row.section ?? ''),
            'from RFP',
          ].filter(Boolean),
          section: String(row.section ?? ''),
          buyer: String(input.card.buyer ?? ''),
          compliance,
          rfpId,
        });
      }
    });

    for (const pair of input.libraryPairs ?? []) {
      const already = input.requirements.some(
        (r) =>
          String(r.text).trim() === pair.q.trim() &&
          String(r.answer ?? '').trim().length >= 12,
      );
      if (already || !pair.a?.trim()) continue;
      await this.knowledge.upsertLibraryPair(user, {
        q: pair.q,
        a: pair.a,
        tags: pair.tags?.length
          ? pair.tags
          : ([String(input.card.segment ?? ''), pair.section, 'from RFP'].filter(
              Boolean,
            ) as string[]),
        section: pair.section,
        buyer: String(input.card.buyer ?? ''),
        rfpId,
      });
    }

    await this.progress.refreshRfpProgress(user, rfpId);
    return { id: rfpId, ...header };
  }
}