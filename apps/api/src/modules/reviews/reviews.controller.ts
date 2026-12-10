import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReviewDecision, Role } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@ApiBearerAuth()
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post('answers/:id/review')
  @Roles(Role.REVIEWER, Role.MANAGER, Role.ADMIN)
  review(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) answerId: string,
    @Body() body: { decision: ReviewDecision; note?: string },
  ) {
    return this.reviews.review(user, answerId, body.decision, body.note);
  }

  @Post('rfps/:id/bulk-approve')
  @Roles(Role.MANAGER, Role.ADMIN)
  bulk(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) rfpId: string,
    @Body('minConfidence') minConfidence: number,
  ) {
    return this.reviews.bulkApprove(
      user.organizationId,
      rfpId,
      minConfidence ?? 0.8,
    );
  }
}