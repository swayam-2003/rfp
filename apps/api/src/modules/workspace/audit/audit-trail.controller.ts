import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { auditCollectionPath } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';

@ApiTags('workspace-audit')
@ApiBearerAuth()
@Controller('workspace/audit')
export class AuditTrailController {
  constructor(private readonly store: DocumentStoreService) {}

  @Get('mine')
  listMyAuditEntries(@CurrentUser() user: AuthUser) {
    return this.store.listCollection(user, auditCollectionPath(user.userId));
  }
}