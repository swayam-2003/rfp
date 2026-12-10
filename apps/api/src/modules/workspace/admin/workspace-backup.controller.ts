import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { RestoreWorkspaceBackupDto } from './dto/restore-workspace-backup.dto';
import { WorkspaceBackupService } from './workspace-backup.service';

@ApiTags('workspace-admin')
@ApiBearerAuth()
@Controller('workspace/admin')
export class WorkspaceBackupController {
  constructor(private readonly backup: WorkspaceBackupService) {}

  @Post('restore-backup')
  restore(@CurrentUser() user: AuthUser, @Body() body: RestoreWorkspaceBackupDto) {
    return this.backup.restoreFromBackup(user, body);
  }
}