import { Body, Controller, Get, Patch, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import {
  PatchAccessConfigDto,
  PatchGeneralSettingsDto,
} from '../../studio-iam/dto/patch-access-config.dto';
import { AccessConfigService } from '../access/access-config.service';
import { StudioSettingsService } from './studio-settings.service';

@ApiTags('workspace-settings')
@ApiBearerAuth()
@Controller('workspace/settings')
export class WorkspaceSettingsController {
  constructor(
    private readonly access: AccessConfigService,
    private readonly settings: StudioSettingsService,
  ) {}

  @Get('access')
  getAccess(@CurrentUser() user: AuthUser) {
    return this.access.getForUi(user);
  }

  @Patch('access')
  @UsePipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  )
  patchAccess(
    @CurrentUser() user: AuthUser,
    @Body() patch: PatchAccessConfigDto,
  ) {
    return this.access.patch(user, patch as Record<string, unknown>);
  }

  @Get('general')
  getGeneral(@CurrentUser() user: AuthUser) {
    return this.settings.getGeneral(user.organizationId);
  }

  @Patch('general')
  patchGeneral(
    @CurrentUser() user: AuthUser,
    @Body() body: PatchGeneralSettingsDto,
  ) {
    return this.settings.patchGeneral(user, body);
  }
}
