import { Injectable, OnModuleInit } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { DEFAULT_MATRIX } from '../access/studio-permissions.catalog';

@Injectable()
export class WorkspaceDataBootstrap implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: DocumentRecordRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    const orgs = await this.prisma.organization.findMany({
      select: { id: true },
    });
    await Promise.all(orgs.map((org) => this.ensureOrgDefaults(org.id)));
  }

  async ensureOrgDefaults(organizationId: string): Promise<void> {
    await this.seedAccessConfig(organizationId);
    await this.seedGeneralSettings(organizationId);
  }

  private async seedAccessConfig(organizationId: string): Promise<void> {
    const existing = await this.documents.getDocument(
      organizationId,
      'access',
      'config',
    );
    const admin = await this.prisma.user.findFirst({
      where: { organizationId, role: Role.ADMIN, isActive: true },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });
    if (existing) {
      const members = {
        ...((existing.members as Record<string, string>) ?? {}),
      };
      let changed = false;
      if (admin && !members[admin.id]) {
        members[admin.id] = 'admin';
        changed = true;
      }
      const ownerUserId =
        typeof existing.ownerUserId === 'string' && existing.ownerUserId
          ? existing.ownerUserId
          : admin?.id;
      if (ownerUserId && existing.ownerUserId !== ownerUserId) {
        changed = true;
      }
      if (changed) {
        await this.documents.setDocument(
          organizationId,
          'access',
          'config',
          {
            ...existing,
            members,
            ownerUserId: ownerUserId ?? '',
            matrix: existing.matrix ?? DEFAULT_MATRIX,
            mgmtMode: existing.mgmtMode ?? 'both',
            teamMode: existing.teamMode ?? 'lead',
            certDays: existing.certDays ?? [90, 30, 7],
            defaultRole: existing.defaultRole ?? 'po',
          },
          'system',
        );
      }
      return;
    }
    await this.documents.setDocument(
      organizationId,
      'access',
      'config',
      {
        defaultRole: 'po',
        members: admin ? { [admin.id]: 'admin' } : {},
        ownerUserId: admin?.id ?? '',
        matrix: DEFAULT_MATRIX,
        mgmtMode: 'both',
        teamMode: 'lead',
        certDays: [90, 30, 7],
      },
      'system',
    );
  }

  private async seedGeneralSettings(organizationId: string): Promise<void> {
    const existing = await this.documents.getDocument(
      organizationId,
      'settings',
      'general',
    );
    if (existing) return;
    await this.documents.setDocument(
      organizationId,
      'settings',
      'general',
      {
        company: 'XpediOo (Eximietas Software)',
        product: 'XpediOo',
        tone: 'clear, confident and specific',
      },
      'system',
    );
  }
}
