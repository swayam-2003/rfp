import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { DocumentRecordRepository } from '../document-store/document-record.repository';

const DEFAULT_ACCESS_CONFIG = {
  defaultRole: 'po',
  members: {},
  matrix: {},
  restrictedDocs: [],
  auditViewers: [],
};

@Injectable()
export class WorkspaceDataBootstrap implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: DocumentRecordRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    const orgs = await this.prisma.organization.findMany({ select: { id: true } });
    await Promise.all(orgs.map((org) => this.seedAccessConfigIfMissing(org.id)));
  }

  async seedAccessConfigIfMissing(organizationId: string): Promise<void> {
    const existing = await this.documents.getDocument(
      organizationId,
      'access',
      'config',
    );
    if (existing) return;
    await this.documents.setDocument(
      organizationId,
      'access',
      'config',
      DEFAULT_ACCESS_CONFIG,
      'system',
    );
  }
}