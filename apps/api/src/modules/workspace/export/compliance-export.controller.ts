import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { ComplianceExportService } from './compliance-export.service';

@ApiTags('workspace-export')
@ApiBearerAuth()
@Controller('workspace/rfps')
export class ComplianceExportController {
  constructor(private readonly exportService: ComplianceExportService) {}

  @Get(':rfpId/export/compliance-matrix.xlsx')
  async downloadMatrix(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.buildComplianceWorkbook(user, rfpId);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="compliance-${rfpId}.xlsx"`,
    );
    res.send(buffer);
  }
}