import { Injectable } from '@nestjs/common';
import { ParseStatus, Prisma, RfpStage } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { RfpRepository } from './rfp.repository';

@Injectable()
export class PrismaRfpRepository extends RfpRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  create(data: Parameters<RfpRepository['create']>[0]) {
    return this.prisma.rfp.create({
      data: {
        ...data,
        estimatedValue: data.estimatedValue
          ? new Prisma.Decimal(data.estimatedValue)
          : undefined,
      },
    });
  }

  async findMany(
    organizationId: string,
    filters: Parameters<RfpRepository['findMany']>[1],
  ) {
    const where: Prisma.RfpWhereInput = {
      organizationId,
      categoryId: filters.categoryId,
      stage: filters.stage,
      ownerId: filters.ownerId,
      OR: filters.search
        ? [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { clientName: { contains: filters.search, mode: 'insensitive' } },
          ]
        : undefined,
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.rfp.findMany({
        where,
        skip: filters.skip,
        take: filters.take,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.rfp.count({ where }),
    ]);
    return { items, total };
  }

  findById(organizationId: string, id: string) {
    return this.prisma.rfp.findFirst({
      where: { id, organizationId },
      include: {
        category: { select: { id: true, name: true } },
      },
    });
  }

  update(organizationId: string, id: string, data: Partial<Prisma.RfpUpdateInput>) {
    return this.prisma.rfp.update({ where: { id }, data });
  }

  async setParseStatus(
    id: string,
    status: ParseStatus,
    progress?: Record<string, unknown>,
  ) {
    await this.prisma.rfp.update({
      where: { id },
      data: {
        parseStatus: status,
        parseProgress: (progress ?? {}) as Prisma.InputJsonValue,
      },
    });
  }
}