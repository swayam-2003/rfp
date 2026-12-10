import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { AssignmentsService } from './assignments.service';

@ApiTags('assignments')
@ApiBearerAuth()
@Controller('assignments')
export class AssignmentsController {
  constructor(private readonly service: AssignmentsService) {}

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mine(user.userId);
  }

  @Post(':id/complete')
  complete(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.complete(id);
  }

  @Post(':id/reassign')
  reassign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('assigneeId') assigneeId: string,
  ) {
    return this.service.reassign(id, assigneeId);
  }
}

@ApiTags('assignments')
@ApiBearerAuth()
@Controller()
export class QuestionAssignmentsController {
  constructor(private readonly service: AssignmentsService) {}

  @Post('questions/:id/assign')
  assign(
    @Param('id', ParseUUIDPipe) questionId: string,
    @Body() body: { assigneeId: string; dueAt?: string },
  ) {
    return this.service.assign(
      questionId,
      body.assigneeId,
      body.dueAt ? new Date(body.dueAt) : undefined,
    );
  }

  @Post('questions/bulk-assign')
  bulk(@Body() body: { questionIds: string[]; assigneeId: string }) {
    return this.service.bulkAssign(body.questionIds, body.assigneeId);
  }
}