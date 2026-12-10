import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RfpStage } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { PipelineService } from './pipeline.service';

@ApiTags('pipeline')
@ApiBearerAuth()
@Controller('pipeline')
export class PipelineController {
  constructor(private readonly pipeline: PipelineService) {}

  @Get()
  board(
    @CurrentUser() user: AuthUser,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.pipeline.board(user.organizationId, categoryId);
  }

  @Get('summary')
  summary(
    @CurrentUser() user: AuthUser,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.pipeline.kanban(user.organizationId, categoryId);
  }
}

@ApiTags('pipeline')
@ApiBearerAuth()
@Controller('rfps/:id')
export class RfpPipelineController {
  constructor(private readonly pipeline: PipelineService) {}

  @Post('transition')
  transition(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('stage') stage: RfpStage,
  ) {
    return this.pipeline.transition(user.organizationId, id, stage);
  }

  @Post('go-no-go')
  goNoGo(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.pipeline.goNoGo(user.organizationId, id);
  }

  @Post('outcome')
  outcome(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('stage') stage: 'WON' | 'LOST',
  ) {
    return this.pipeline.outcome(user.organizationId, id, stage);
  }
}