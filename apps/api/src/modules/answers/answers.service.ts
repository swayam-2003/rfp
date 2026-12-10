import { Injectable, NotFoundException } from '@nestjs/common';
import { QuestionStatus } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from '../../database/prisma.service';
import { AiService } from '../ai/ai.service';
import { HybridSearchService } from '../search/hybrid-search.service';

const draftSchema = z.object({
  body: z.string(),
  citations: z.array(z.unknown()).default([]),
  confidence: z.number().optional(),
});

@Injectable()
export class AnswersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly search: HybridSearchService,
    private readonly ai: AiService,
  ) {}

  list(questionId: string) {
    return this.prisma.answer.findMany({
      where: { questionId },
      orderBy: { version: 'desc' },
    });
  }

  async upsertHuman(questionId: string, organizationId: string, body: string) {
    const question = await this.ensureQuestion(organizationId, questionId);
    const latest = await this.prisma.answer.findFirst({
      where: { questionId },
      orderBy: { version: 'desc' },
    });
    const answer = await this.prisma.answer.create({
      data: {
        questionId,
        body,
        isAi: false,
        version: (latest?.version ?? 0) + 1,
      },
    });
    await this.prisma.question.update({
      where: { id: question.id },
      data: { status: QuestionStatus.DRAFTED },
    });
    return answer;
  }

  async draft(questionId: string, organizationId: string, userId?: string) {
    const question = await this.ensureQuestion(organizationId, questionId);
    const rfp = await this.prisma.rfp.findUniqueOrThrow({
      where: { id: question.rfpId },
      include: { category: true },
    });
    const passages = await this.search.search({
      organizationId,
      query: question.text,
      categoryId: rfp.categoryId,
      domainId: question.domainId ?? undefined,
    });
    const drafted = await this.ai.generateJson({
      organizationId,
      purpose: 'draft-answer',
      system: `Category: ${rfp.category.name}. ${rfp.category.answerGuidance ?? ''}`,
      user: question.text,
      schema: draftSchema,
    });
    const confidence = drafted.confidence ?? (passages[0]?.score ?? 0.3);
    const status =
      confidence < 0.45 ? QuestionStatus.GAP : QuestionStatus.DRAFTED;
    const latest = await this.prisma.answer.findFirst({
      where: { questionId },
      orderBy: { version: 'desc' },
    });
    const answer = await this.prisma.answer.create({
      data: {
        questionId,
        body: drafted.body,
        citations: drafted.citations as never,
        isAi: true,
        version: (latest?.version ?? 0) + 1,
      },
    });
    await this.prisma.question.update({
      where: { id: questionId },
      data: { status, confidence },
    });
    return { answer, confidence, status };
  }

  async draftAll(rfpId: string, organizationId: string, userId: string) {
    const questions = await this.prisma.question.findMany({
      where: { rfpId, organizationId },
    });
    const results: Awaited<ReturnType<AnswersService['draft']>>[] = [];
    for (const q of questions) {
      results.push(await this.draft(q.id, organizationId, userId));
    }
    return results;
  }

  async promoteToKnowledge(answerId: string, organizationId: string) {
    const answer = await this.prisma.answer.findUniqueOrThrow({
      where: { id: answerId },
      include: { question: true },
    });
    return this.prisma.knowledgeEntry.create({
      data: {
        organizationId,
        title: answer.question.text.slice(0, 120),
        answer: answer.body,
        lifecycle: 'PENDING_REVIEW',
      },
    });
  }

  private async ensureQuestion(organizationId: string, questionId: string) {
    const question = await this.prisma.question.findFirst({
      where: { id: questionId, organizationId },
    });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }
}