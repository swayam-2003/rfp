import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { OrganizationsService } from './organizations.service';

@ApiTags('organizations')
@ApiBearerAuth()
@Controller('organization')
export class OrganizationsController {
  constructor(private readonly service: OrganizationsService) {}

  @Get('settings')
  settings(@CurrentUser() user: AuthUser) {
    return this.service.getSettings(user.organizationId);
  }

  @Patch('settings')
  @Roles(Role.ADMIN)
  patch(
    @CurrentUser() user: AuthUser,
    @Body() body: { settings: Record<string, unknown> },
  ) {
    return this.service.patchSettings(user.organizationId, body.settings ?? {});
  }
}