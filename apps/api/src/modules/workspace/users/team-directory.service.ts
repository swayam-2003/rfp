import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { generateEntityId } from '../core/entity-id.generator';
import { WorkspaceCollections } from '../core/workspace-collections';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { StudioPermissionService } from '../access/studio-permission.service';

export type TeamPerson = {
  id: string;
  name: string;
  email: string;
  department?: string;
  module?: string;
  userId?: string;
};

@Injectable()
export class TeamDirectoryService {
  constructor(
    private readonly documents: DocumentRecordRepository,
    private readonly permissions: StudioPermissionService,
  ) {}

  async list(user: AuthUser): Promise<TeamPerson[]> {
    const rows = await this.documents.listDocuments(
      user.organizationId,
      WorkspaceCollections.team,
    );
    return rows.map((row) => this.toPerson(row.id, row.data));
  }

  async get(user: AuthUser, id: string): Promise<TeamPerson> {
    const data = await this.documents.getDocument(
      user.organizationId,
      WorkspaceCollections.team,
      id,
    );
    if (!data) throw new NotFoundException('Person not found');
    return this.toPerson(id, data);
  }

  async create(
    user: AuthUser,
    input: {
      name: string;
      email: string;
      department?: string;
      module?: string;
      userId?: string;
    },
  ) {
    await this.permissions.assertCan(user, 'people.manage');
    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    if (!name || !email) {
      throw new BadRequestException('name and email are required');
    }
    const id = generateEntityId();
    const data = {
      name,
      email,
      department: input.department?.trim() || '',
      module: input.module?.trim() || '',
      userId: input.userId?.trim() || '',
      createdAt: Date.now(),
      by: user.userId,
    };
    await this.documents.setDocument(
      user.organizationId,
      WorkspaceCollections.team,
      id,
      data,
      user.userId,
    );
    return this.toPerson(id, data);
  }

  async update(
    user: AuthUser,
    id: string,
    patch: Partial<{
      name: string;
      email: string;
      department: string;
      module: string;
      userId: string;
    }>,
  ) {
    await this.permissions.assertCan(user, 'people.manage');
    const existing = await this.documents.getDocument(
      user.organizationId,
      WorkspaceCollections.team,
      id,
    );
    if (!existing) throw new NotFoundException('Person not found');
    const next = {
      ...existing,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.email !== undefined
        ? { email: patch.email.trim().toLowerCase() }
        : {}),
      ...(patch.department !== undefined
        ? { department: patch.department.trim() }
        : {}),
      ...(patch.module !== undefined ? { module: patch.module.trim() } : {}),
      ...(patch.userId !== undefined ? { userId: patch.userId.trim() } : {}),
    };
    await this.documents.setDocument(
      user.organizationId,
      WorkspaceCollections.team,
      id,
      next,
      user.userId,
    );
    return this.toPerson(id, next);
  }

  async remove(user: AuthUser, id: string) {
    await this.permissions.assertCan(user, 'people.manage');
    await this.documents.deleteDocument(
      user.organizationId,
      WorkspaceCollections.team,
      id,
      user.userId,
    );
    return { ok: true };
  }

  /**
   * Ensure a team roster row exists for a Prisma user (no people.manage check).
   * Call only after a higher gate such as settings.manage / seed / OAuth link.
   */
  async linkOrCreatePerson(
    organizationId: string,
    actorUserId: string,
    input: {
      userId: string;
      name: string;
      email: string;
      department?: string;
      module?: string;
    },
  ): Promise<string> {
    const linked = await this.findLinkedPersonId(
      organizationId,
      input.userId,
      input.email,
    );
    if (linked) return linked;
    const id = generateEntityId();
    const data = {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      department: input.department?.trim() || '',
      module: input.module?.trim() || '',
      userId: input.userId,
      createdAt: Date.now(),
      by: actorUserId,
    };
    await this.documents.setDocument(
      organizationId,
      WorkspaceCollections.team,
      id,
      data,
      actorUserId,
    );
    return id;
  }

  async findLinkedPersonId(
    organizationId: string,
    userId: string,
    email?: string,
  ): Promise<string | undefined> {
    const rows = await this.documents.listDocuments(
      organizationId,
      WorkspaceCollections.team,
    );
    const byUser = rows.find(
      (row) => String(row.data?.userId ?? '') === userId,
    );
    if (byUser) return byUser.id;
    if (email) {
      const needle = email.trim().toLowerCase();
      const byEmail = rows.find(
        (row) => String(row.data?.email ?? '').toLowerCase() === needle,
      );
      if (byEmail) {
        if (!byEmail.data?.userId) {
          await this.documents.patchDocument(
            organizationId,
            WorkspaceCollections.team,
            byEmail.id,
            { userId },
            userId,
          );
        }
        return byEmail.id;
      }
    }
    return undefined;
  }

  /** Suggest people whose module text overlaps requirement section/text. */
  suggestOwners(
    people: TeamPerson[],
    requirementText: string,
  ): TeamPerson[] {
    const hay = requirementText.toLowerCase();
    return people
      .map((p) => {
        const module = (p.module ?? '').toLowerCase();
        if (!module) return { p, score: 0 };
        const tokens = module.split(/[,;/|\s]+/).filter((t) => t.length > 2);
        const score = tokens.reduce(
          (n, t) => n + (hay.includes(t) ? 1 : 0),
          0,
        );
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.p);
  }

  private toPerson(
    id: string,
    data: Record<string, unknown>,
  ): TeamPerson {
    return {
      id,
      name: String(data.name ?? ''),
      email: String(data.email ?? ''),
      department: String(data.department ?? ''),
      module: String(data.module ?? ''),
      userId: String(data.userId ?? '') || undefined,
    };
  }
}
