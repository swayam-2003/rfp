import {
  Category,
  CreateCategoryData,
  UpdateCategoryData,
} from '../category.types';

export abstract class CategoryRepository {
  abstract findAll(organizationId: string): Promise<Category[]>;
  abstract findById(
    organizationId: string,
    id: string,
  ): Promise<Category | null>;
  abstract findBySlug(
    organizationId: string,
    slug: string,
  ): Promise<Category | null>;
  abstract create(data: CreateCategoryData): Promise<Category>;
  abstract update(
    organizationId: string,
    id: string,
    data: UpdateCategoryData,
  ): Promise<Category>;
  abstract archive(organizationId: string, id: string): Promise<void>;
  abstract countActiveRfps(organizationId: string, id: string): Promise<number>;
}