import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { DomainRepository } from './domain.repository';

@Injectable()
export class PrismaDomainRepository extends DomainRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findAll(organizationId: string) {
    return this.prisma.domain.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  findById(organizationId: string, id: string) {
    return this.prisma.domain.findFirst({ where: { id, organizationId } });
  }

  create(
    organizationId: string,
    data: {
      name: string;
      description?: string;
      ownerId?: string;
      backupOwnerId?: string;
    },
  ) {
    return this.prisma.domain.create({ data: { organizationId, ...data } });
  }

  update(
    organizationId: string,
    id: string,
    data: Parameters<DomainRepository['update']>[2],
  ) {
    return this.prisma.domain.update({
      where: { id },
      data,
    });
  }
}