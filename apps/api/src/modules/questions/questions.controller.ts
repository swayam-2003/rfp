import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { QuestionStatus } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthUser } from '../../common/types/auth-user';
import { HybridSearchService } from '../search/hybrid-search.service';
import { QuestionsService } from './questions.service';

@ApiTags('questions')
@ApiBearerAuth()
@Controller()
export class QuestionsController {
  constructor(
    private readonly questions: QuestionsService,
    private readonly search: HybridSearchService,
  ) {}

  @Get('rfps/:rfpId/questions')
  listByRfp(
    @CurrentUser() user: AuthUser,
    @Param('rfpId', ParseUUIDPipe) rfpId: string,
    @Query() pagination: PaginationQueryDto,
    @Query('status') status?: QuestionStatus,
    @Query('domainId') domainId?: string,
    @Query('assigneeId') assigneeId?: string,
  ) {
    return this.questions.list(user.organizationId, rfpId, {
      ...pagination,
      status,
      domainId,
      assigneeId,
    });
  }

  @Post('rfps/:rfpId/questions')
  create(
    @CurrentUser() user: AuthUser,
    @Param('rfpId', ParseUUIDPipe) rfpId: string,
    @Body() body: { text: string; domainId?: string; mandatory?: boolean },
  ) {
    return this.questions.create(user.organizationId, rfpId, body);
  }

  @Patch('questions/:id')
  patch(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.questions.patch(user.organizationId, id, body);
  }

  @Delete('questions/:id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.questions.remove(user.organizationId, id);
  }

  @Get('questions/:id/sources')
  sources(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.questions.getOrFail(user.organizationId, id).then((q) =>
      this.search.search({
        organizationId: user.organizationId,
        query: q.text,
        domainId: q.domainId ?? undefined,
      }),
    );
  }

  @Post('questions/bulk-update')
  bulk(
    @CurrentUser() user: AuthUser,
    @Body()
    body: {
      ids: string[];
      domainId?: string;
      assigneeId?: string;
      status?: QuestionStatus;
    },
  ) {
    return this.questions.bulkUpdate(user.organizationId, body.ids, body);
  }
}