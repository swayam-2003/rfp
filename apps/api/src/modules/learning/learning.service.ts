import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Events } from '../../common/events/events';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class LearningService {
  constructor(private readonly prisma: PrismaService) {}

  @OnEvent(Events.AnswerApproved)
  async onApproved(payload: {
    questionId: string;
    organizationId: string;
    answerId: string;
  }) {
    const answer = await this.prisma.answer.findUnique({
      where: { id: payload.answerId },
      include: { question: { include: { rfp: true } } },
    });
    if (!answer || answer.isAi) {
      return;
    }
    await this.prisma.knowledgeEntry.create({
      data: {
        organizationId: payload.organizationId,
        title: answer.question.text.slice(0, 120),
        answer: answer.body,
        lifecycle: 'PENDING_REVIEW',
        categories: {
          create: [{ categoryId: answer.question.rfp.categoryId }],
        },
      },
    });
  }

  gapClusters(organizationId: string) {
    return this.prisma.question.findMany({
      where: { organizationId, status: 'GAP' },
      select: { id: true, text: true, rfpId: true },
      take: 100,
    });
  }
}