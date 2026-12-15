import { Injectable } from '@nestjs/common';
import { extractUploadText } from '../../../common/utils/extract-upload-text';
import type { AuthUser } from '../../../common/types/auth-user';
import { StudioPermissionService } from '../access/studio-permission.service';
import { RfpAiCompletionService } from '../ai/rfp-ai-completion.service';
import { generateEntityId } from '../core/entity-id.generator';
import { WorkspaceCollections } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';
import { KnowledgeCaptureService } from '../rfp-workspace/knowledge-capture.service';
import { BlobStorageService } from '../blobs/blob-storage.service';

@Injectable()
export class KnowledgeHubWorkspaceService {
  constructor(
    private readonly store: DocumentStoreService,
    private readonly ai: RfpAiCompletionService,
    private readonly knowledge: KnowledgeCaptureService,
    private readonly permissions: StudioPermissionService,
    private readonly blobs: BlobStorageService,
  ) {}

  async ingestSourceFile(
    user: AuthUser,
    file: Express.Multer.File,
    options?: { restricted?: boolean; parseLibrary?: boolean },
  ) {
    await this.permissions.assertCan(user, 'kb.edit');
    const name = file.originalname ?? 'document';
    const text = await extractUploadText(file);
    const id = generateEntityId();
    const stored = await this.blobs.saveUploadedBlob(
      user,
      file.buffer,
      file.mimetype,
    );
    await this.store.writeDocument(
      user,
      'set',
      WorkspaceCollections.sources,
      id,
      {
        name,
        blobId: stored.id,
        mimeType: file.mimetype ?? 'application/octet-stream',
        sizeBytes: file.buffer?.byteLength ?? 0,
        chars: text.length,
        truncated: text.length > 28_000,
        text: text.slice(0, 80_000),
        restricted: Boolean(options?.restricted),
        origin: 'upload',
        addedAt: Date.now(),
        by: user.userId,
      },
    );

    let libraryCount = 0;
    let factCount = 0;
    if (options?.parseLibrary !== false && text.length > 200) {
      try {
        const extracted = await this.ai.extractLibraryFromSource(
          user,
          name,
          text,
        );
        for (const pair of extracted.pairs ?? []) {
          const ok = await this.knowledge.upsertLibraryPair(user, {
            q: pair.q,
            a: pair.a,
            tags: [...(pair.tags ?? []), 'from document'].filter(Boolean),
            section: pair.section,
          });
          if (ok) libraryCount += 1;
        }
        for (const fact of extracted.facts ?? []) {
          const ok = await this.knowledge.upsertFact(user, fact);
          if (ok) factCount += 1;
        }
      } catch {
        // source still saved
      }
    }

    return { id, libraryCount, factCount, chars: text.length };
  }
}
