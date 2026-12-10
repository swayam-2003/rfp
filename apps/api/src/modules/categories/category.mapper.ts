import { Category } from './category.types';

export function toCategoryResponse(category: Category) {
  return {
    id: category.id,
    organizationId: category.organizationId,
    name: category.name,
    slug: category.slug,
    description: category.description,
    color: category.color,
    parentId: category.parentId,
    answerGuidance: category.answerGuidance,
    defaultDueBufferDays: category.defaultDueBufferDays,
    isActive: category.isActive,
  };
}