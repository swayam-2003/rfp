import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { WorkspaceCollections } from '../core/workspace-collections';
import { DocumentStoreService } from '../document-store/document-store.service';

@ApiTags('workspace-settings')
@ApiBearerAuth()
@Controller('workspace/settings')
export class WorkspaceSettingsController {
  constructor(private readonly store: DocumentStoreService) {}

  @Get('access')
  readAccessConfig(@CurrentUser() user: AuthUser) {
    return this.store.readDocument(user, WorkspaceCollections.access, 'config');
  }

  @Patch('access')
  patchAccessConfig(
    @CurrentUser() user: AuthUser,
    @Body() patch: Record<string, unknown>,
  ) {
    return this.store.writeDocument(
      user,
      'update',
      WorkspaceCollections.access,
      'config',
      patch,
    );
  }
}