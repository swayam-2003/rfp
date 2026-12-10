import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { toCategoryResponse } from './category.mapper';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const items = await this.service.list(user.organizationId);
    return items.map(toCategoryResponse);
  }

  @Get('overview')
  overview(@CurrentUser() user: AuthUser) {
    return this.service.overview(user.organizationId);
  }

  @Get(':id')
  async get(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return toCategoryResponse(
      await this.service.getOrFail(user.organizationId, id),
    );
  }

  @Post()
  @Roles(Role.ADMIN, Role.MANAGER)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateCategoryDto) {
    return toCategoryResponse(
      await this.service.create(user.organizationId, dto),
    );
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return toCategoryResponse(
      await this.service.update(user.organizationId, id, dto),
    );
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(204)
  archive(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.archive(user.organizationId, id);
  }

  @Put(':id/domain-owners')
  @Roles(Role.ADMIN, Role.MANAGER)
  setDomainOwners(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { owners: { domainId: string; ownerId: string }[] },
  ) {
    return this.service.setDomainOwners(
      user.organizationId,
      id,
      body.owners ?? [],
    );
  }
}