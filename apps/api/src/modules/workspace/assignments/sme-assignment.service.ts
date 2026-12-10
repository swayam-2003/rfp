import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { generateEntityId } from '../core/entity-id.generator';
import { WorkspaceCollections, requirementsCollectionPath } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';
import { CreateSmeAskDto } from './dto/create-sme-ask.dto';

@Injectable()
export class SmeAssignmentService {
  constructor(private readonly store: DocumentStoreService) {}

  listOpenAsks(user: AuthUser) {
    return this.store.listCollection(user, WorkspaceCollections.asks);
  }

  async createSmeAsk(user: AuthUser, dto: CreateSmeAskDto) {
    const requirement = await this.store.readDocument(
      user,
      requirementsCollectionPath(dto.rfpId),
      dto.requirementId,
    );
    const row = requirement.data ?? {};
    const rfp = await this.store.readDocument(user, WorkspaceCollections.rfps, dto.rfpId);
    const askId = generateEntityId();
    await this.store.writeDocument(user, 'set', WorkspaceCollections.asks, askId, {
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
    });
    await this.store.writeDocument(
      user,
      'update',
      requirementsCollectionPath(dto.rfpId),
      dto.requirementId,
      { askId },
    );
    return { id: askId };
  }
}