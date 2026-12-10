import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { QuestionStatus, ReviewDecision } from '@prisma/client';
import { Events } from '../../common/events/events';
import { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  async review(
    user: AuthUser,
    answerId: string,
    decision: ReviewDecision,
    note?: string,
  ) {
    const answer = await this.prisma.answer.findUniqueOrThrow({
      where: { id: answerId },
      include: { question: true },
    });
    const review = await this.prisma.review.create({
      data: {
        answerId,
        reviewerId: user.userId,
        decision,
        note,
      },
    });
    if (decision === ReviewDecision.APPROVE) {
      await this.prisma.question.update({
        where: { id: answer.questionId },
        data: { status: QuestionStatus.APPROVED },
      });
      this.events.emit(Events.AnswerApproved, {
        answerId,
        questionId: answer.questionId,
        organizationId: answer.question.organizationId,
      });
    }
    return review;
  }

  bulkApprove(
    organizationId: string,
    rfpId: string,
    minConfidence: number,
  ) {
    return this.prisma.question.updateMany({
      where: {
        organizationId,
        rfpId,
        confidence: { gte: minConfidence },
      },
      data: { status: QuestionStatus.APPROVED },
    });
  }
}