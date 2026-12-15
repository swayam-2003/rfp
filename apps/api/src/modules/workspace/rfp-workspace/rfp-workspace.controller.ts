import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { PatchRequirementDto } from './dto/patch-requirement.dto';
import { PatchRfpDto } from './dto/patch-rfp.dto';
import { RfpWorkspaceService } from './rfp-workspace.service';

@ApiTags('workspace-rfp')
@ApiBearerAuth()
@Controller('workspace/rfps')
export class RfpWorkspaceController {
  constructor(private readonly workspace: RfpWorkspaceService) {}

  @Get()
  listRfps(@CurrentUser() user: AuthUser) {
    return this.workspace.listRfps(user);
  }

  @Get(':rfpId')
  getRfp(@CurrentUser() user: AuthUser, @Param('rfpId') rfpId: string) {
    return this.workspace.getRfpById(user, rfpId);
  }

  @Get(':rfpId/requirements')
  listRequirements(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
  ) {
    return this.workspace.listRequirements(user, rfpId);
  }

  @Patch(':rfpId')
  @UsePipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  )
  patchRfp(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
    @Body() body: PatchRfpDto,
  ) {
    return this.workspace.patchRfp(user, rfpId, body.patch ?? {});
  }

  @Delete(':rfpId')
  deleteRfp(@CurrentUser() user: AuthUser, @Param('rfpId') rfpId: string) {
    return this.workspace.deleteRfp(user, rfpId);
  }

  @Patch(':rfpId/requirements/:requirementId')
  @UsePipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  )
  patchRequirement(
    @CurrentUser() user: AuthUser,
    @Param('rfpId') rfpId: string,
    @Param('requirementId') requirementId: string,
    @Body() body: PatchRequirementDto,
  ) {
    return this.workspace.patchRequirement(
      user,
      rfpId,
      requirementId,
      body.patch,
    );
  }
}