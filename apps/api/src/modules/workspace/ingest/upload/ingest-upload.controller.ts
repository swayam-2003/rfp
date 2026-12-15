import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../../common/types/auth-user';
import { multerMemoryOptions } from '../../../../infra/upload/multer-memory';
import { StartIngestUploadDto } from './dto/start-ingest-upload.dto';
import { UploadIngestChunkDto } from './dto/upload-ingest-chunk.dto';
import { IngestUploadService } from './ingest-upload.service';

@ApiTags('workspace-ingest')
@ApiBearerAuth()
@Controller('workspace/ingest/upload')
export class IngestUploadController {
  constructor(private readonly uploads: IngestUploadService) {}

  @Post('sessions')
  startSession(
    @CurrentUser() user: AuthUser,
    @Body() body: StartIngestUploadDto,
  ) {
    return this.uploads.startSession(user, body.files);
  }

  @Post('sessions/:sessionId/files/:fileIndex/chunks')
  @UseInterceptors(FileInterceptor('chunk', multerMemoryOptions))
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  uploadChunk(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
    @Param('fileIndex', ParseIntPipe) fileIndex: number,
    @Body() body: UploadIngestChunkDto,
    @UploadedFile() chunk: Express.Multer.File,
  ) {
    if (!chunk?.buffer?.length) {
      throw new BadRequestException('chunk file is required');
    }
    return this.uploads.uploadChunk(
      user,
      sessionId,
      fileIndex,
      body.chunkIndex,
      chunk.buffer,
    );
  }

  @Post('sessions/:sessionId/files/:fileIndex/complete')
  completeFile(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
    @Param('fileIndex', ParseIntPipe) fileIndex: number,
  ) {
    return this.uploads.completeFile(user, sessionId, fileIndex);
  }

  @Post('sessions/:sessionId/parse')
  parseSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
  ) {
    return this.uploads.parseSession(user, sessionId);
  }

  @Delete('sessions/:sessionId')
  cancelSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
  ) {
    return this.uploads.cancelSession(user, sessionId);
  }
}