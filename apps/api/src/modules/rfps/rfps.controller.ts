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
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthUser } from '../../common/types/auth-user';
import { multerMemoryOptions } from '../../infra/upload/multer-memory';
import { RfpsService } from './rfps.service';

@ApiTags('rfps')
@ApiBearerAuth()
@Controller('rfps')
export class RfpsController {
  constructor(private readonly service: RfpsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
    @Query('categoryId') categoryId?: string,
    @Query('stage') stage?: string,
    @Query('ownerId') ownerId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.list(user.organizationId, {
      ...pagination,
      categoryId,
      stage,
      ownerId,
      search,
    });
  }

  @Post('intake/extract')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 8, multerMemoryOptions))
  extractIntake(
    @CurrentUser() user: AuthUser,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.extractIntake(user, files ?? []);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.getOrFail(user.organizationId, id);
  }

  @Get(':id/progress')
  progress(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.progress(user.organizationId, id);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 32, multerMemoryOptions))
  create(
    @CurrentUser() user: AuthUser,
    @Body()
    body: {
      title: string;
      clientName: string;
      categoryId: string;
      dueDate?: string;
      estimatedValue?: string;
      intakeNotes?: string;
    },
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.create(
      user,
      {
        ...body,
        estimatedValue: body.estimatedValue
          ? Number(body.estimatedValue)
          : undefined,
      },
      files ?? [],
    );
  }

  @Patch(':id')
  patch(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.patch(user.organizationId, id, body);
  }

  @Post(':id/files')
  @UseInterceptors(FilesInterceptor('files', 32, multerMemoryOptions))
  addFiles(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.addFiles(user.organizationId, id, files ?? []);
  }

  @Post(':id/move-category')
  moveCategory(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('categoryId') categoryId: string,
  ) {
    return this.service.moveCategory(user.organizationId, id, categoryId);
  }

  @Post(':id/suggest-category')
  suggestCategory(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.suggestCategory(user, id);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.patch(user.organizationId, id, {});
    return { deleted: true };
  }
}