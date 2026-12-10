import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { map, Observable } from 'rxjs';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { DocumentSyncService } from './document-sync.service';

@ApiTags('workspace-documents')
@ApiBearerAuth()
@Controller('workspace/documents')
export class DocumentSyncController {
  constructor(private readonly sync: DocumentSyncService) {}

  @Sse('events')
  liveUpdates(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    return this.sync.watchOrganization(user.organizationId).pipe(
      map((change) => ({
        data: {
          path: change.collectionPath,
          id: change.documentId,
          by: change.userId,
        },
      })),
    );
  }
}