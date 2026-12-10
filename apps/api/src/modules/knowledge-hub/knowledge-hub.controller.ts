import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { KnowledgeHubService } from './knowledge-hub.service';

@ApiTags('knowledge-hub')
@ApiBearerAuth()
@Controller('knowledge/entries')
export class KnowledgeHubController {
  constructor(private readonly service: KnowledgeHubService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.service.list(user.organizationId);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.get(user.organizationId, id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body()
    body: {
      title: string;
      answer: string;
      categoryIds?: string[];
      ownerId?: string;
    },
  ) {
    return this.service.create(user.organizationId, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.update(user.organizationId, id, body);
  }

  @Put(':id/categories')
  setCategories(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { categoryIds: string[] },
  ) {
    return this.service.setCategories(
      user.organizationId,
      id,
      body.categoryIds ?? [],
    );
  }

  @Put(':id/variants/:categoryId')
  setVariant(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() body: { answer: string },
  ) {
    return this.service.setVariant(
      user.organizationId,
      id,
      categoryId,
      body.answer,
    );
  }

  @Post(':id/approve')
  approve(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.approve(user.organizationId, id);
  }
}