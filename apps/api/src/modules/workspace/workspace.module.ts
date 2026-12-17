import { Module } from '@nestjs/common';
import { StorageModule } from '../../infra/storage/storage.module';
import { AiModule } from '../ai/ai.module';
import { UsersModule } from '../users/users.module';
import { WorkspaceBackupController } from './admin/workspace-backup.controller';
import { WorkspaceBackupService } from './admin/workspace-backup.service';
import { RfpAiCompletionController } from './ai/rfp-ai-completion.controller';
import { RfpAiCompletionService } from './ai/rfp-ai-completion.service';
import { AccessConfigService } from './access/access-config.service';
import { StudioPermissionGuard } from './access/studio-permission.guard';
import { StudioPermissionService } from './access/studio-permission.service';
import { WorkspaceAccessService } from './access/workspace-access.service';
import { AuditTrailController } from './audit/audit-trail.controller';
import { BlobStorageController } from './blobs/blob-storage.controller';
import { BlobStorageService } from './blobs/blob-storage.service';
import { WorkspaceDataBootstrap } from './bootstrap/workspace-data.bootstrap';
import { NamedCollectionsController } from './collections/named-collections.controller';
import { WorkspacePublicController } from './config/workspace-public.controller';
import { DocumentRecordRepository } from './document-store/document-record.repository';
import { DocumentStoreController } from './document-store/document-store.controller';
import { DocumentStoreService } from './document-store/document-store.service';
import { DocumentSyncController } from './document-store/document-sync.controller';
import { DocumentSyncService } from './document-store/document-sync.service';
import { PrismaDocumentRecordRepository } from './document-store/prisma-document-record.repository';
import { ComplianceExportController } from './export/compliance-export.controller';
import { ComplianceExportService } from './export/compliance-export.service';
import { RfpIngestController } from './ingest/rfp-ingest.controller';
import { ExtractionEngineService } from './ingest/extract/extraction-engine.service';
import { RfpIngestService } from './ingest/rfp-ingest.service';
import { IngestUploadController } from './ingest/upload/ingest-upload.controller';
import { IngestUploadSessionRepository } from './ingest/upload/ingest-upload-session.repository';
import { IngestUploadService } from './ingest/upload/ingest-upload.service';
import { MemoryIngestUploadSessionRepository } from './ingest/upload/memory-ingest-upload-session.repository';
import { KnowledgeCaptureService } from './rfp-workspace/knowledge-capture.service';
import { RfpProgressService } from './rfp-workspace/rfp-progress.service';
import { RfpWorkspaceController } from './rfp-workspace/rfp-workspace.controller';
import { RfpWorkspaceService } from './rfp-workspace/rfp-workspace.service';
import { SmeAssignmentController } from './assignments/sme-assignment.controller';
import { SmeAssignmentService } from './assignments/sme-assignment.service';
import { StudioSettingsService } from './settings/studio-settings.service';
import { WorkspaceSettingsController } from './settings/workspace-settings.controller';
import { TeamDirectoryService } from './users/team-directory.service';
import { WorkspaceDirectoryController } from './users/workspace-directory.controller';
import { KnowledgeHubWorkspaceController } from './knowledge/knowledge-hub-workspace.controller';
import { KnowledgeHubWorkspaceService } from './knowledge/knowledge-hub-workspace.service';
import { StudioMemberService } from '../studio-iam/studio-member.service';

@Module({
  imports: [UsersModule, StorageModule, AiModule],
  controllers: [
    DocumentStoreController,
    DocumentSyncController,
    WorkspacePublicController,
    BlobStorageController,
    RfpWorkspaceController,
    RfpIngestController,
    IngestUploadController,
    NamedCollectionsController,
    WorkspaceDirectoryController,
    WorkspaceBackupController,
    RfpAiCompletionController,
    SmeAssignmentController,
    ComplianceExportController,
    WorkspaceSettingsController,
    AuditTrailController,
    KnowledgeHubWorkspaceController,
  ],
  providers: [
    DocumentStoreService,
    DocumentSyncService,
    StudioPermissionService,
    StudioPermissionGuard,
    AccessConfigService,
    WorkspaceAccessService,
    TeamDirectoryService,
    StudioSettingsService,
    BlobStorageService,
    WorkspaceDataBootstrap,
    RfpWorkspaceService,
    RfpProgressService,
    KnowledgeCaptureService,
    RfpIngestService,
    ExtractionEngineService,
    IngestUploadService,
    {
      provide: IngestUploadSessionRepository,
      useClass: MemoryIngestUploadSessionRepository,
    },
    WorkspaceBackupService,
    RfpAiCompletionService,
    SmeAssignmentService,
    ComplianceExportService,
    StudioMemberService,
    KnowledgeHubWorkspaceService,
    {
      provide: DocumentRecordRepository,
      useClass: PrismaDocumentRecordRepository,
    },
  ],
  exports: [
    DocumentStoreService,
    DocumentRecordRepository,
    WorkspaceAccessService,
    StudioPermissionService,
    AccessConfigService,
    TeamDirectoryService,
    StudioMemberService,
    RfpWorkspaceService,
  ],
})
export class WorkspaceModule {}
