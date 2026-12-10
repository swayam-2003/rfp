import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { slugify } from '../../common/utils/slugify';
import { PrismaService } from '../../database/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './category.types';
import { CategoryRepository } from './repositories/category.repository';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly prisma: PrismaService,
  ) {}

  list(organizationId: string) {
    return this.categories.findAll(organizationId);
  }

  async getOrFail(organizationId: string, id: string): Promise<Category> {
    const category = await this.categories.findById(organizationId, id);
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async create(
    organizationId: string,
    dto: CreateCategoryDto,
  ): Promise<Category> {
    const slug = slugify(dto.name);
    const existing = await this.categories.findBySlug(organizationId, slug);
    if (existing) {
      throw new ConflictException('Category already exists');
    }

    return this.categories.create({
      organizationId,
      slug,
      name: dto.name,
      description: dto.description ?? null,
      color: dto.color ?? null,
      parentId: dto.parentId ?? null,
      answerGuidance: dto.answerGuidance ?? null,
      defaultDueBufferDays: dto.defaultDueBufferDays ?? 2,
    });
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<Category> {
    await this.getOrFail(organizationId, id);
    return this.categories.update(organizationId, id, dto);
  }

  async archive(organizationId: string, id: string) {
    await this.getOrFail(organizationId, id);
    const active = await this.categories.countActiveRfps(organizationId, id);
    if (active > 0) {
      throw new ConflictException('Category has active RFPs');
    }
    await this.categories.archive(organizationId, id);
  }

  overview(organizationId: string) {
    return this.prisma.category.findMany({
      where: { organizationId, isActive: true },
      include: {
        _count: {
          select: { rfps: true, entries: true },
        },
      },
    });
  }

  setDomainOwners(
    organizationId: string,
    categoryId: string,
    owners: { domainId: string; ownerId: string }[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.getOrFail(organizationId, categoryId);
      await tx.categoryDomainOwner.deleteMany({ where: { categoryId } });
      if (owners.length) {
        await tx.categoryDomainOwner.createMany({
          data: owners.map((o) => ({
            categoryId,
            domainId: o.domainId,
            ownerId: o.ownerId,
          })),
        });
      }
      return tx.categoryDomainOwner.findMany({ where: { categoryId } });
    });
  }
}