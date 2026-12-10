import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { multerMemoryOptions } from '../../../infra/upload/multer-memory';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { BlobStorageService } from './blob-storage.service';

@ApiTags('workspace-blobs')
@ApiBearerAuth()
@Controller('workspace/blobs')
export class BlobStorageController {
  constructor(private readonly blobs: BlobStorageService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', multerMemoryOptions))
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const buffer = file?.buffer ?? Buffer.alloc(0);
    return this.blobs.saveUploadedBlob(user, buffer, file?.mimetype);
  }

  @Get(':id')
  async download(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { body, mimeType } = await this.blobs.readBlob(user, id);
    res.setHeader('Content-Type', mimeType);
    res.send(body);
  }
}