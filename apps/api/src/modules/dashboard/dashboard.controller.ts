import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser, @Query() query: Record<string, string>) {
    return this.dashboard.summary(user.organizationId, query);
  }

  @Get('funnel')
  funnel(
    @CurrentUser() user: AuthUser,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.dashboard.funnel(user.organizationId, categoryId);
  }

  @Get('deadlines')
  deadlines(
    @CurrentUser() user: AuthUser,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.dashboard.deadlines(user.organizationId, categoryId);
  }

  @Get('workload')
  workload(@CurrentUser() user: AuthUser) {
    return this.dashboard.workload(user.organizationId);
  }

  @Get('win-loss')
  winLoss(
    @CurrentUser() user: AuthUser,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.dashboard.winLoss(user.organizationId, categoryId);
  }

  @Get('ai')
  ai(@CurrentUser() user: AuthUser) {
    return this.dashboard.aiStats(user.organizationId);
  }

  @Get('knowledge')
  knowledge(@CurrentUser() user: AuthUser) {
    return this.dashboard.knowledge(user.organizationId);
  }

  @Get('gaps')
  gaps(@CurrentUser() user: AuthUser) {
    return this.dashboard.gaps(user.organizationId);
  }

  @Get('categories')
  categories(@CurrentUser() user: AuthUser) {
    return this.dashboard.categories(user.organizationId);
  }
}