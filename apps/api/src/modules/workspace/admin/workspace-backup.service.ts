import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../common/types/auth-user';
import { WorkspaceAccessService } from '../access/workspace-access.service';
import { assertCollectionPath } from '../core/collection-path.validator';
import { BlobStorageService } from '../blobs/blob-storage.service';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import { RestoreWorkspaceBackupDto } from './dto/restore-workspace-backup.dto';

const BACKUP_FORMATS = new Set([
  'xpedioo-rfp-studio-backup',
  'xpedioo-rfp-workspace-backup',
]);

@Injectable()
export class WorkspaceBackupService {
  constructor(
    private readonly documents: DocumentRecordRepository,
    private readonly access: WorkspaceAccessService,
    private readonly blobs: BlobStorageService,
  ) {}

  async restoreFromBackup(user: AuthUser, backup: RestoreWorkspaceBackupDto) {
    const role = await this.access.resolveRole(user);
    if (role !== 'admin') {
      throw new ForbiddenException({
        code: 'permission_denied',
        message: 'Only Admins can restore a backup.',
      });
    }
    if (!BACKUP_FORMATS.has(backup.format)) {
      throw new BadRequestException({
        code: 'invalid_argument',
        message: 'That file is not a recognized workspace backup.',
      });
    }
    let records = 0;
    for (const [path, docs] of Object.entries(backup.collections ?? {})) {
      assertCollectionPath(path);
      for (const doc of docs) {
        await this.documents.setDocument(
          user.organizationId,
          path,
          doc.id,
          doc.data,
          user.userId,
        );
        records += 1;
      }
    }
    let blobCount = 0;
    for (const blob of Object.values(backup.blobs ?? {})) {
      const buffer = Buffer.from(blob.b64, 'base64');
      await this.blobs.saveUploadedBlob(user, buffer, blob.type);
      blobCount += 1;
    }
    return { records, blobs: blobCount };
  }
}