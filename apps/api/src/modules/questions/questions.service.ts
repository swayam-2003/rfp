import { Injectable, NotFoundException } from '@nestjs/common';
import { QuestionStatus } from '@prisma/client';
import { buildPaginated } from '../../common/utils/paginate';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  list(
    organizationId: string,
    rfpId: string,
    query: {
      status?: QuestionStatus;
      domainId?: string;
      assigneeId?: string;
      page?: number;
      pageSize?: number;
    },
  ) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    return this.prisma.$transaction(async (tx) => {
      const where = {
        organizationId,
        rfpId,
        status: query.status,
        domainId: query.domainId,
        assigneeId: query.assigneeId,
      };
      const [items, total] = await Promise.all([
        tx.question.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { createdAt: 'asc' },
        }),
        tx.question.count({ where }),
      ]);
      return buildPaginated(items, total, page, pageSize);
    });
  }

  async getOrFail(organizationId: string, id: string) {
    const row = await this.prisma.question.findFirst({
      where: { id, organizationId },
    });
    if (!row) {
      throw new NotFoundException('Question not found');
    }
    return row;
  }

  create(
    organizationId: string,
    rfpId: string,
    data: { text: string; domainId?: string; mandatory?: boolean },
  ) {
    return this.prisma.question.create({
      data: { organizationId, rfpId, ...data },
    });
  }

  async patch(organizationId: string, id: string, data: Record<string, unknown>) {
    await this.getOrFail(organizationId, id);
    return this.prisma.question.update({ where: { id }, data });
  }

  async remove(organizationId: string, id: string) {
    await this.getOrFail(organizationId, id);
    await this.prisma.question.delete({ where: { id } });
  }

  bulkUpdate(
    organizationId: string,
    ids: string[],
    data: { domainId?: string; assigneeId?: string; status?: QuestionStatus },
  ) {
    return this.prisma.question.updateMany({
      where: { organizationId, id: { in: ids } },
      data,
    });
  }
}