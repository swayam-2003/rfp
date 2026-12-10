import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { DomainRepository } from './repositories/domain.repository';

@Injectable()
export class DomainsService {
  constructor(
    private readonly domains: DomainRepository,
    private readonly prisma: PrismaService,
  ) {}

  list(organizationId: string) {
    return this.domains.findAll(organizationId);
  }

  async getOrFail(organizationId: string, id: string) {
    const row = await this.domains.findById(organizationId, id);
    if (!row) {
      throw new NotFoundException('Domain not found');
    }
    return row;
  }

  async create(
    organizationId: string,
    data: {
      name: string;
      description?: string;
      ownerId?: string;
      backupOwnerId?: string;
    },
  ) {
    const dup = await this.prisma.domain.findFirst({
      where: { organizationId, name: data.name },
    });
    if (dup) {
      throw new ConflictException('Domain already exists');
    }
    return this.domains.create(organizationId, data);
  }

  async update(
    organizationId: string,
    id: string,
    data: Partial<{
      name: string;
      description: string | null;
      ownerId: string | null;
      backupOwnerId: string | null;
    }>,
  ) {
    await this.getOrFail(organizationId, id);
    return this.domains.update(organizationId, id, data);
  }

  async archive(organizationId: string, id: string) {
    await this.getOrFail(organizationId, id);
    return this.domains.update(organizationId, id, { isActive: false });
  }

  workload(organizationId: string, id: string) {
    return this.prisma.question.groupBy({
      by: ['status'],
      where: { organizationId, domainId: id },
      _count: true,
    });
  }
}