import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../common/types/auth-user';
import { CreateSmeAskDto } from './dto/create-sme-ask.dto';
import { SmeAssignmentService } from './sme-assignment.service';

@ApiTags('workspace-assignments')
@ApiBearerAuth()
@Controller('workspace/assignments')
export class SmeAssignmentController {
  constructor(private readonly assignments: SmeAssignmentService) {}

  @Get()
  listAsks(@CurrentUser() user: AuthUser) {
    return this.assignments.listOpenAsks(user);
  }

  @Post('sme-ask')
  createAsk(@CurrentUser() user: AuthUser, @Body() body: CreateSmeAskDto) {
    return this.assignments.createSmeAsk(user, body);
  }
}