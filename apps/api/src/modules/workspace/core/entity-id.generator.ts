import { randomUUID } from 'node:crypto';

export function generateEntityId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 12);
}

export function requirementDocumentId(index: number): string {
  return `q${String(index + 1).padStart(4, '0')}`;
}