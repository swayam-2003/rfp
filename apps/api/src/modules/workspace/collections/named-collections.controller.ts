import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { WorkspaceCollections } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';

const TOP_LEVEL_COLLECTIONS = new Set<string>(Object.values(WorkspaceCollections));

@ApiTags('workspace-collections')
@ApiBearerAuth()
@Controller('workspace/collections')
export class NamedCollectionsController {
  constructor(private readonly store: DocumentStoreService) {}

  @Get(':collectionName')
  listByName(
    @CurrentUser() user: AuthUser,
    @Param('collectionName') collectionName: string,
  ) {
    if (!TOP_LEVEL_COLLECTIONS.has(collectionName)) {
      return [];
    }
    return this.store.listCollection(user, collectionName);
  }
}