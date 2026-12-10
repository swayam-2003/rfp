import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { AppConfigService } from '../../../config/app-config.service';
import { UsersService } from '../../users/users.service';
import { WorkspaceAccessService } from '../access/workspace-access.service';

@ApiTags('workspace')
@Controller('workspace')
export class WorkspacePublicController {
  constructor(
    private readonly config: AppConfigService,
    private readonly users: UsersService,
    private readonly access: WorkspaceAccessService,
  ) {}

  @Public()
  @Get('config')
  async readPublicConfig() {
    const count = await this.users.countActiveUsers();
    return {
      ai: Boolean(this.config.ai.anthropicApiKey),
      signupOpen: this.config.allowSelfRegister,
      hasUsers: count > 0,
    };
  }

  @ApiBearerAuth()
  @Get('me')
  async readCurrentUser(@CurrentUser() user: AuthUser) {
    const profile = await this.users.findById(user.userId);
    const role = await this.access.resolveRole(user);
    return {
      id: user.userId,
      email: profile?.email ?? '',
      name: profile?.name ?? '',
      role,
    };
  }
}