import { Domain } from '@prisma/client';

export abstract class DomainRepository {
  abstract findAll(organizationId: string): Promise<Domain[]>;
  abstract findById(
    organizationId: string,
    id: string,
  ): Promise<Domain | null>;
  abstract create(
    organizationId: string,
    data: {
      name: string;
      description?: string;
      ownerId?: string;
      backupOwnerId?: string;
    },
  ): Promise<Domain>;
  abstract update(
    organizationId: string,
    id: string,
    data: Partial<{
      name: string;
      description: string | null;
      ownerId: string | null;
      backupOwnerId: string | null;
      isActive: boolean;
    }>,
  ): Promise<Domain>;
}