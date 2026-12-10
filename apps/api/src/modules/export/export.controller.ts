import { Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { ExportService } from './export.service';

@ApiTags('export')
@ApiBearerAuth()
@Controller('rfps/:id/export')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get('checklist')
  checklist(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.exportService.checklist(user.organizationId, id);
  }

  @Post()
  export(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('format') format: 'xlsx' | 'docx' | 'original' = 'xlsx',
  ) {
    return this.exportService.exportRfp(user.organizationId, id, format);
  }
}