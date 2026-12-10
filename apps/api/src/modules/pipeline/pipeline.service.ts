import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { RfpStage } from '@prisma/client';
import { Events } from '../../common/events/events';
import { PrismaService } from '../../database/prisma.service';

const PIPELINE_STAGES: RfpStage[] = [
  'INTAKE',
  'GO_NO_GO',
  'DRAFTING',
  'REVIEW',
  'APPROVED',
  'SUBMITTED',
  'WON',
  'LOST',
  'NO_GO',
];

const ALLOWED: Record<RfpStage, RfpStage[]> = {
  INTAKE: ['GO_NO_GO', 'NO_GO'],
  GO_NO_GO: ['DRAFTING', 'NO_GO'],
  DRAFTING: ['REVIEW'],
  REVIEW: ['APPROVED', 'DRAFTING'],
  APPROVED: ['SUBMITTED'],
  SUBMITTED: ['WON', 'LOST'],
  WON: [],
  LOST: [],
  NO_GO: [],
};

@Injectable()
export class PipelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  kanban(organizationId: string, categoryId?: string) {
    return this.prisma.rfp.groupBy({
      by: ['stage'],
      where: { organizationId, categoryId },
      _count: true,
    });
  }

  listByStage(organizationId: string, categoryId?: string) {
    return this.prisma.rfp.findMany({
      where: { organizationId, categoryId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async board(organizationId: string, categoryId?: string) {
    const rfps = await this.listByStage(organizationId, categoryId);
    return {
      columns: PIPELINE_STAGES.map((stage) => ({
        stage,
        items: rfps
          .filter((r) => r.stage === stage)
          .map((r) => ({
            id: r.id,
            title: r.title,
            clientName: r.clientName,
            categoryId: r.categoryId,
            dueDate: r.dueDate,
          })),
      })),
    };
  }

  async transition(organizationId: string, rfpId: string, stage: RfpStage) {
    const rfp = await this.prisma.rfp.findFirst({
      where: { id: rfpId, organizationId },
    });
    if (!rfp) {
      throw new ConflictException('RFP not found');
    }
    const allowed = ALLOWED[rfp.stage] ?? [];
    if (!allowed.includes(stage)) {
      throw new ConflictException(`Cannot move from ${rfp.stage} to ${stage}`);
    }
    if (stage === 'APPROVED' || stage === 'SUBMITTED') {
      const pending = await this.prisma.question.count({
        where: {
          rfpId,
          organizationId,
          mandatory: true,
          status: { not: 'APPROVED' },
        },
      });
      if (pending > 0) {
        throw new ConflictException('Mandatory questions must be approved first');
      }
    }
    const updated = await this.prisma.rfp.update({
      where: { id: rfpId },
      data: { stage },
    });
    this.events.emit(Events.RfpStageChanged, {
      rfpId,
      organizationId,
      stage,
    });
    return updated;
  }

  goNoGo(organizationId: string, rfpId: string) {
    return this.prisma.rfp
      .findFirst({ where: { id: rfpId, organizationId }, include: { questions: true } })
      .then((rfp) => {
        if (!rfp) {
          throw new ConflictException('RFP not found');
        }
        const open = rfp.questions.filter((q) => q.status === 'OPEN').length;
        const coverage = rfp.questions.length
          ? 1 - open / rfp.questions.length
          : 0;
        return {
          score: Math.round(coverage * 100),
          breakdown: [
            { label: 'coverage', value: coverage },
            { label: 'questions', value: rfp.questions.length },
          ],
        };
      });
  }

  outcome(organizationId: string, rfpId: string, stage: 'WON' | 'LOST') {
    return this.transition(organizationId, rfpId, stage);
  }
}