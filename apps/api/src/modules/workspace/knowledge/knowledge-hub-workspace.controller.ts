import {
  Controller,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { multerMemoryOptions } from '../../../infra/upload/multer-memory';
import { KnowledgeHubWorkspaceService } from './knowledge-hub-workspace.service';

@ApiTags('workspace-knowledge')
@ApiBearerAuth()
@Controller('workspace/knowledge')
export class KnowledgeHubWorkspaceController {
  constructor(private readonly knowledge: KnowledgeHubWorkspaceService) {}

  @Post('sources/upload')
  @UseInterceptors(FileInterceptor('file', multerMemoryOptions))
  uploadSource(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Query('restricted') restricted?: string,
    @Query('parse') parse?: string,
  ) {
    return this.knowledge.ingestSourceFile(user, file, {
      restricted: restricted === '1' || restricted === 'true',
      parseLibrary: parse !== '0' && parse !== 'false',
    });
  }
}
