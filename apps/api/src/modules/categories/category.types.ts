export interface Category {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  parentId: string | null;
  answerGuidance: string | null;
  defaultDueBufferDays: number;
  isActive: boolean;
  createdAt?: Date;
}

export type CreateCategoryData = Omit<Category, 'id' | 'isActive' | 'createdAt'>;
export type UpdateCategoryData = Partial<
  Omit<CreateCategoryData, 'organizationId' | 'slug'>
>;