import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private dateFilter(from?: string, to?: string) {
    if (!from && !to) {
      return undefined;
    }
    return {
      gte: from ? new Date(from) : undefined,
      lte: to ? new Date(to) : undefined,
    };
  }

  async summary(
    organizationId: string,
    query: { from?: string; to?: string; categoryId?: string; ownerId?: string },
  ) {
    const createdAt = this.dateFilter(query.from, query.to);
    const where = {
      organizationId,
      categoryId: query.categoryId,
      ownerId: query.ownerId,
      createdAt,
    };
    const [rfps, openQuestions, staleEntries] = await Promise.all([
      this.prisma.rfp.count({ where }),
      this.prisma.question.count({
        where: { organizationId, status: 'OPEN', rfp: { categoryId: query.categoryId } },
      }),
      this.prisma.knowledgeEntry.count({
        where: { organizationId, lifecycle: 'STALE' },
      }),
    ]);
    return { rfps, openQuestions, staleEntries };
  }

  funnel(organizationId: string, categoryId?: string) {
    return this.prisma.rfp.groupBy({
      by: ['stage'],
      where: { organizationId, categoryId },
      _count: true,
    });
  }

  deadlines(organizationId: string, categoryId?: string) {
    return this.prisma.rfp.findMany({
      where: {
        organizationId,
        categoryId,
        dueDate: { not: null },
        stage: { notIn: ['WON', 'LOST', 'NO_GO'] },
      },
      orderBy: { dueDate: 'asc' },
      take: 20,
    });
  }

  workload(organizationId: string) {
    return this.prisma.assignment.groupBy({
      by: ['assigneeId', 'status'],
      where: { question: { organizationId } },
      _count: true,
    });
  }

  winLoss(organizationId: string, categoryId?: string) {
    return this.prisma.rfp.groupBy({
      by: ['stage'],
      where: {
        organizationId,
        categoryId,
        stage: { in: ['WON', 'LOST'] },
      },
      _count: true,
    });
  }

  aiStats(organizationId: string) {
    return this.prisma.aiRun.groupBy({
      by: ['success'],
      where: { organizationId },
      _count: true,
    });
  }

  knowledge(organizationId: string) {
    return this.prisma.knowledgeEntry.groupBy({
      by: ['lifecycle'],
      where: { organizationId },
      _count: true,
    });
  }

  gaps(organizationId: string) {
    return this.prisma.question.count({
      where: { organizationId, status: 'GAP' },
    });
  }

  categories(organizationId: string) {
    return this.prisma.category.findMany({
      where: { organizationId, isActive: true },
      include: {
        _count: { select: { rfps: true } },
      },
    });
  }
}