import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class FrameworksService {
  constructor(private readonly prisma: PrismaService) {}

  list(organizationId: string) {
    return this.prisma.framework.findMany({
      where: { organizationId },
      orderBy: { name: 'asc' },
    });
  }

  async create(
    organizationId: string,
    data: { name: string; code: string; description?: string },
  ) {
    const dup = await this.prisma.framework.findFirst({
      where: { organizationId, code: data.code },
    });
    if (dup) {
      throw new ConflictException('Framework code exists');
    }
    return this.prisma.framework.create({ data: { organizationId, ...data } });
  }

  async update(
    organizationId: string,
    id: string,
    data: Partial<{ name: string; description: string | null }>,
  ) {
    await this.ensure(organizationId, id);
    return this.prisma.framework.update({ where: { id }, data });
  }

  async remove(organizationId: string, id: string) {
    await this.ensure(organizationId, id);
    await this.prisma.framework.delete({ where: { id } });
  }

  private async ensure(organizationId: string, id: string) {
    const row = await this.prisma.framework.findFirst({
      where: { id, organizationId },
    });
    if (!row) {
      throw new NotFoundException('Framework not found');
    }
  }
}