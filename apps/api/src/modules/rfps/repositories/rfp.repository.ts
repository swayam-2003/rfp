import { ParseStatus, Prisma, Rfp, RfpStage } from '@prisma/client';

export abstract class RfpRepository {
  abstract create(data: {
    organizationId: string;
    ownerId: string;
    categoryId: string;
    title: string;
    clientName: string;
    dueDate?: Date | null;
    estimatedValue?: string | null;
    stage?: RfpStage;
    parseProgress?: Prisma.InputJsonValue;
  }): Promise<Rfp>;

  abstract findMany(
    organizationId: string,
    filters: {
      categoryId?: string;
      stage?: RfpStage;
      ownerId?: string;
      search?: string;
      skip: number;
      take: number;
    },
  ): Promise<{ items: Rfp[]; total: number }>;

  abstract findById(organizationId: string, id: string): Promise<Rfp | null>;
  abstract update(
    organizationId: string,
    id: string,
    data: Prisma.RfpUpdateInput,
  ): Promise<Rfp>;
  abstract setParseStatus(
    id: string,
    status: ParseStatus,
    progress?: Record<string, unknown>,
  ): Promise<void>;
}