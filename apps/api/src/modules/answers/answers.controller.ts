import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { AnswersService } from './answers.service';

@ApiTags('answers')
@ApiBearerAuth()
@Controller()
export class AnswersController {
  constructor(private readonly answers: AnswersService) {}

  @Get('questions/:id/answers')
  list(@Param('id', ParseUUIDPipe) questionId: string) {
    return this.answers.list(questionId);
  }

  @Put('questions/:id/answer')
  upsert(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) questionId: string,
    @Body() body: { body: string },
  ) {
    return this.answers.upsertHuman(questionId, user.organizationId, body.body);
  }

  @Post('questions/:id/draft')
  draft(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) questionId: string,
  ) {
    return this.answers.draft(questionId, user.organizationId, user.userId);
  }

  @Post('rfps/:id/draft-all')
  draftAll(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) rfpId: string,
  ) {
    return this.answers.draftAll(rfpId, user.organizationId, user.userId);
  }

  @Post('answers/:id/promote-to-knowledge')
  promote(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) answerId: string,
  ) {
    return this.answers.promoteToKnowledge(answerId, user.organizationId);
  }
}