import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { AppConfigService } from '../../../config/app-config.service';
import { UsersService } from '../../users/users.service';
import { StudioPermissionService } from '../access/studio-permission.service';
import { TeamDirectoryService } from '../users/team-directory.service';

@ApiTags('workspace')
@Controller('workspace')
export class WorkspacePublicController {
  constructor(
    private readonly config: AppConfigService,
    private readonly users: UsersService,
    private readonly permissions: StudioPermissionService,
    private readonly team: TeamDirectoryService,
  ) {}

  @Public()
  @Get('config')
  async readPublicConfig() {
    const count = await this.users.countActiveUsers();
    return {
      ai: Boolean(
        this.config.ai.openaiApiKey ||
          this.config.ai.openrouterApiKey ||
          this.config.ai.anthropicApiKey,
      ),
      signupOpen: this.config.allowSelfRegister,
      hasUsers: count > 0,
      googleOAuth: Boolean(this.config.oauth.google.clientId),
    };
  }

  @ApiBearerAuth()
  @Get('me')
  async readCurrentUser(@CurrentUser() user: AuthUser) {
    const profile = await this.users.findById(user.userId);
    const session = await this.permissions.describeSession(user);
    const linkedPersonId = await this.team.findLinkedPersonId(
      user.organizationId,
      user.userId,
      profile?.email,
    );
    return {
      id: user.userId,
      email: profile?.email ?? '',
      name: profile?.name ?? '',
      role: session.studioRole,
      studioRole: session.studioRole,
      roleLabel: session.roleLabel,
      isAdmin: session.isAdmin,
      mgmtMode: session.mgmtMode,
      permissions: session.permissions,
      canManageSettings: session.canManageSettings,
      linkedPersonId: linkedPersonId ?? null,
    };
  }
}
