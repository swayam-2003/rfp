import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { generateEntityId } from '../core/entity-id.generator';
import {
  WorkspaceCollections,
  requirementsCollectionPath,
} from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';
import { isMeaningfulBidderAnswer } from '../core/vendor-answer.util';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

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
    const rfp = await this.store.readDocument(
      user,
      WorkspaceCollections.rfps,
      rfpId,
    );
    const row = requirement.data ?? {};
    const q = String(row.text ?? '').trim().slice(0, 1500);
    const a = String(patch.answer ?? row.answer ?? '')
      .trim()
      .slice(0, 4000);
    const compliance = String(patch.compliance ?? row.compliance ?? '');
    if (!q || !isMeaningfulBidderAnswer(a, q)) return;
    if (compliance === 'Needs input') return;

    const segment = String(rfp.data?.segment ?? '');
    const section = String(row.section ?? '');
    const tags = [segment, section, 'from RFP'].filter(Boolean);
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
        q,
        a,
        compliance: patch.compliance ?? row.compliance ?? '',
        section,
        tags,
        buyer: rfp.data?.buyer ?? '',
        ownerId: user.userId,
        reviewed: todayIso(),
        uses: 1,
        createdAt: Date.now(),
        capturedAt: Date.now(),
      },
    );
  }

  async upsertLibraryPair(
    user: AuthUser,
    pair: {
      q: string;
      a: string;
      tags?: string[];
      section?: string;
      buyer?: string;
      compliance?: string;
      rfpId?: string;
      id?: string;
    },
  ) {
    const q = pair.q.trim().slice(0, 1500);
    const a = pair.a.trim().slice(0, 4000);
    if (!q || !a) return null;
    const id = pair.id ?? generateEntityId();
    await this.store.writeDocument(
      user,
      'set',
      WorkspaceCollections.library,
      id,
      {
        q,
        a,
        tags: pair.tags?.length
          ? pair.tags
          : [pair.section, 'from RFP'].filter(Boolean),
        section: pair.section ?? '',
        buyer: pair.buyer ?? '',
        compliance: pair.compliance ?? '',
        rfpId: pair.rfpId ?? '',
        ownerId: user.userId,
        reviewed: todayIso(),
        uses: 0,
        createdAt: Date.now(),
      },
    );
    return id;
  }

  async upsertFact(
    user: AuthUser,
    fact: { name: string; value: string; id?: string },
  ) {
    const name = fact.name.trim();
    const value = fact.value.trim();
    if (!name || !value) return null;
    const id = fact.id ?? generateEntityId();
    await this.store.writeDocument(user, 'set', WorkspaceCollections.facts, id, {
      name,
      value,
      updatedAt: Date.now(),
      by: user.userId,
    });
    return id;
  }
}
