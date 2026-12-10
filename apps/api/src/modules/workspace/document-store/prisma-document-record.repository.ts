import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import {
  DocumentRecord,
  DocumentRecordRepository,
} from './document-record.repository';

function clonePayload(value: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

@Injectable()
export class PrismaDocumentRecordRepository extends DocumentRecordRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listDocuments(
    organizationId: string,
    collectionPath: string,
  ): Promise<DocumentRecord[]> {
    const rows = await this.prisma.workspaceDocument.findMany({
      where: { organizationId, collectionPath },
      orderBy: { documentId: 'asc' },
    });
    return rows.map((row) => ({
      id: row.documentId,
      data: row.payload as Record<string, unknown>,
    }));
  }

  async getDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
  ): Promise<Record<string, unknown> | null> {
    const row = await this.prisma.workspaceDocument.findUnique({
      where: {
        organizationId_collectionPath_documentId: {
          organizationId,
          collectionPath,
          documentId,
        },
      },
    });
    return row ? (row.payload as Record<string, unknown>) : null;
  }

  async setDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
    data: Record<string, unknown>,
    userId: string,
  ): Promise<void> {
    const payload = clonePayload(data) as Prisma.InputJsonValue;
    await this.prisma.workspaceDocument.upsert({
      where: {
        organizationId_collectionPath_documentId: {
          organizationId,
          collectionPath,
          documentId,
        },
      },
      create: {
        organizationId,
        collectionPath,
        documentId,
        payload,
        createdByUserId: userId,
        updatedByUserId: userId,
      },
      update: { payload, updatedByUserId: userId },
    });
  }

  async patchDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
    data: Record<string, unknown>,
    userId: string,
  ): Promise<void> {
    const existing = await this.getDocument(organizationId, collectionPath, documentId);
    if (!existing) {
      throw new NotFoundException({
        code: 'not_found',
        message: `No document to update: ${collectionPath}/${documentId}`,
      });
    }
    await this.setDocument(
      organizationId,
      collectionPath,
      documentId,
      { ...existing, ...clonePayload(data) },
      userId,
    );
  }

  async deleteDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
    _userId: string,
  ): Promise<void> {
    await this.prisma.workspaceDocument.deleteMany({
      where: { organizationId, collectionPath, documentId },
    });
  }
}