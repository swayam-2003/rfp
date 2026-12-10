import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { AiRunService } from '../ai/ai-run.service';
import { AuditService } from './audit.service';

@ApiTags('audit')
@ApiBearerAuth()
@Controller()
export class AuditController {
  constructor(
    private readonly audit: AuditService,
    private readonly aiRuns: AiRunService,
  ) {}

  @Get('rfps/:id/activity')
  rfpActivity(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.audit.activity(user.organizationId, 'rfp', id);
  }

  @Get('audit/ai-runs')
  aiRunsList(@CurrentUser() user: AuthUser) {
    return this.aiRuns.list(user.organizationId);
  }
}