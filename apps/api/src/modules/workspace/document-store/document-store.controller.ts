import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { WriteDocumentDto } from './dto/write-document.dto';
import { DocumentStoreService } from './document-store.service';

@ApiTags('workspace-documents')
@ApiBearerAuth()
@Controller('workspace/documents')
export class DocumentStoreController {
  constructor(private readonly store: DocumentStoreService) {}

  @Get('list')
  listCollection(@CurrentUser() user: AuthUser, @Query('path') path: string) {
    return this.store.listCollection(user, path);
  }

  @Get('read')
  readDocument(
    @CurrentUser() user: AuthUser,
    @Query('path') path: string,
    @Query('id') id: string,
  ) {
    return this.store.readDocument(user, path, id);
  }

  @Post('write')
  writeDocument(@CurrentUser() user: AuthUser, @Body() body: WriteDocumentDto) {
    return this.store.writeDocument(user, body.op, body.path, body.id, body.data);
  }
}