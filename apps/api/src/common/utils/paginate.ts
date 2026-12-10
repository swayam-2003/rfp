import { PaginatedResponse } from '../dto/paginated-response.dto';

export function buildPaginated<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): PaginatedResponse<T> {
  return { items, page, pageSize, total };
}