import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import {
  CreateCategoryData,
  UpdateCategoryData,
} from '../category.types';
import { CategoryRepository } from './category.repository';

@Injectable()
export class PrismaCategoryRepository extends CategoryRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findAll(organizationId: string) {
    return this.prisma.category.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  findById(organizationId: string, id: string) {
    return this.prisma.category.findFirst({ where: { id, organizationId } });
  }

  findBySlug(organizationId: string, slug: string) {
    return this.prisma.category.findFirst({ where: { organizationId, slug } });
  }

  create(data: CreateCategoryData) {
    return this.prisma.category.create({ data });
  }

  update(organizationId: string, id: string, data: UpdateCategoryData) {
    return this.prisma.category.update({ where: { id }, data });
  }

  async archive(organizationId: string, id: string) {
    await this.prisma.category.update({
      where: { id },
      data: { isActive: false },
    });
  }

  countActiveRfps(organizationId: string, id: string) {
    return this.prisma.rfp.count({
      where: {
        organizationId,
        categoryId: id,
        stage: { notIn: ['WON', 'LOST', 'NO_GO'] },
      },
    });
  }
}