import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ParseStatus, QuestionStatus } from '@prisma/client';
import { z } from 'zod';
import { Events } from '../../../common/events/events';
import { QUEUE_EXTRACT } from '../../../infra/queue/queue.constants';
import { PrismaService } from '../../../database/prisma.service';
import { AiService } from '../../ai/ai.service';

const extractSchema = z.object({
  questions: z.array(
    z.object({
      text: z.string(),
      mandatory: z.boolean().optional(),
      questionType: z.string().optional(),
    }),
  ),
});

@Processor(QUEUE_EXTRACT)
export class ExtractProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly events: EventEmitter2,
  ) {
    super();
  }

  async process(
    job: Job<{ rfpId: string; organizationId: string; text: string }>,
  ) {
    await this.prisma.rfp.update({
      where: { id: job.data.rfpId },
      data: { parseStatus: ParseStatus.EXTRACTING },
    });
    const extracted = await this.ai.generateJson({
      organizationId: job.data.organizationId,
      purpose: 'extract-questions',
      system: 'Extract RFP questions',
      user: job.data.text || 'No text',
      schema: extractSchema,
    });
    for (const [idx, q] of extracted.questions.entries()) {
      await this.prisma.question.create({
        data: {
          organizationId: job.data.organizationId,
          rfpId: job.data.rfpId,
          text: q.text,
          mandatory: q.mandatory ?? false,
          questionType: q.questionType,
          status: QuestionStatus.OPEN,
          sourceRef: { type: 'synthetic', index: idx } as object,
        },
      });
    }
    await this.prisma.rfp.update({
      where: { id: job.data.rfpId },
      data: {
        parseStatus: ParseStatus.READY,
        parseProgress: { step: 'extract', count: extracted.questions.length },
      },
    });
    this.events.emit(Events.RfpParsed, { rfpId: job.data.rfpId });
    this.events.emit(Events.QuestionNeedsOwner, {
      rfpId: job.data.rfpId,
      organizationId: job.data.organizationId,
    });
  }
}