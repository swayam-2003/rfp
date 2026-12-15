import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { multerMemoryOptions } from '../../../infra/upload/multer-memory';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { CreateRfpFromUploadDto } from './dto/create-rfp-from-upload.dto';
import { RfpIngestService } from './rfp-ingest.service';

@ApiTags('workspace-ingest')
@ApiBearerAuth()
@Controller('workspace/ingest')
export class RfpIngestController {
  constructor(private readonly ingest: RfpIngestService) {}

  @Post('parse')
  @UseInterceptors(FileInterceptor('file', multerMemoryOptions))
  parseUpload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.ingest.parseUploadedFile(file, user);
  }

  @Post('create')
  @UsePipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  )
  createFromUpload(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateRfpFromUploadDto,
  ) {
    return this.ingest.createRfpFromUpload(user, body);
  }

  @Post('sample')
  createSample(@CurrentUser() user: AuthUser) {
    return this.ingest.createRfpFromUpload(user, {
      buyer: 'Demo Co-operative Bank (sample)',
      title: 'Supply, implementation and support of ITSM & ITAM solution',
      tenderNo: 'DCB/IT/2026/114',
      dueDate: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
      summary:
        'Sample RFP — walk through qualify, answer, review, export, and outcome.',
      sourceFile: 'Sample RFP',
      requirements: [
        {
          ref: '1.1',
          section: 'General',
          text: 'The solution shall be deployable fully on-premises in the Bank’s data centre.',
          mandatory: true,
        },
        {
          ref: '2.1',
          section: 'ITSM',
          text: 'Provide ITIL-aligned Incident, Problem, Change and Service Request management.',
          mandatory: true,
        },
        {
          ref: '3.1',
          section: 'ITAM',
          text: 'Track software licences including Microsoft core/CAL metrics.',
          mandatory: true,
        },
      ],
    });
  }
}