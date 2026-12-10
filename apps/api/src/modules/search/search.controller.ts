import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { HybridSearchService } from './hybrid-search.service';

@ApiTags('search')
@ApiBearerAuth()
@Controller('search')
export class SearchController {
  constructor(private readonly search: HybridSearchService) {}

  @Get()
  query(
    @CurrentUser() user: AuthUser,
    @Query('q') q: string,
    @Query('categoryId') categoryId?: string,
    @Query('domainId') domainId?: string,
  ) {
    return this.search.search({
      organizationId: user.organizationId,
      query: q ?? '',
      categoryId,
      domainId,
    });
  }
}