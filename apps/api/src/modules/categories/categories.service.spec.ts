import { ConflictException } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { Category } from './category.types';
import {
  CreateCategoryData,
  UpdateCategoryData,
} from './category.types';
import { CategoryRepository } from './repositories/category.repository';

class FakeCategoryRepository extends CategoryRepository {
  private items: Category[] = [];

  findAll(organizationId: string) {
    return Promise.resolve(
      this.items.filter((c) => c.organizationId === organizationId && c.isActive),
    );
  }

  findById(organizationId: string, id: string) {
    return Promise.resolve(
      this.items.find((c) => c.id === id && c.organizationId === organizationId) ??
        null,
    );
  }

  findBySlug(organizationId: string, slug: string) {
    return Promise.resolve(
      this.items.find(
        (c) => c.slug === slug && c.organizationId === organizationId,
      ) ?? null,
    );
  }

  async create(data: CreateCategoryData) {
    const row: Category = {
      id: `cat-${this.items.length + 1}`,
      isActive: true,
      ...data,
    };
    this.items.push(row);
    return row;
  }

  update(_organizationId: string, id: string, data: UpdateCategoryData) {
    const idx = this.items.findIndex((c) => c.id === id);
    this.items[idx] = { ...this.items[idx], ...data };
    return Promise.resolve(this.items[idx]);
  }

  archive(_organizationId: string, id: string) {
    const row = this.items.find((c) => c.id === id);
    if (row) row.isActive = false;
    return Promise.resolve();
  }

  countActiveRfps() {
    return Promise.resolve(0);
  }
}

describe('CategoriesService', () => {
  it('rejects duplicate category names', async () => {
    const repo = new FakeCategoryRepository();
    const prisma = {} as never;
    const service = new CategoriesService(repo, prisma);
    await service.create('org1', { name: 'Healthcare' });
    await expect(service.create('org1', { name: 'Healthcare' })).rejects.toThrow(
      ConflictException,
    );
  });
});