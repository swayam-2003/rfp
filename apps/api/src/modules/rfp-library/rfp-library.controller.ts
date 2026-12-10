import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createReadStream } from 'fs';
import type { Response } from 'express';
import { RfpLibraryService } from './rfp-library.service';

@ApiTags('rfp-library')
@ApiBearerAuth()
@Controller('rfp-library')
export class RfpLibraryController {
  constructor(private readonly library: RfpLibraryService) {}

  @Get('clients')
  listClients() {
    return this.library.listClients();
  }

  @Get('clients/:slug')
  listClientRoot(
    @Param('slug') slug: string,
    @Query('path') relativePath?: string,
  ) {
    return this.library.listEntries(slug, relativePath ?? '');
  }

  @Get('clients/:slug/download')
  async download(
    @Param('slug') slug: string,
    @Query('path') relativePath: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const file = await this.library.openFile(slug, relativePath);
    res.set({
      'Content-Type': file.mimeType,
      'Content-Length': file.size,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.name)}"`,
    });
    return new StreamableFile(createReadStream(file.fullPath));
  }
}