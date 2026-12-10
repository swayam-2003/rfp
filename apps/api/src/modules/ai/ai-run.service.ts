import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AiRunService {
  constructor(private readonly prisma: PrismaService) {}

  log(input: {
    organizationId: string;
    purpose: string;
    model: string;
    inputTokens?: number;
    outputTokens?: number;
    success: boolean;
  }) {
    return this.prisma.aiRun.create({
      data: {
        organizationId: input.organizationId,
        purpose: input.purpose,
        model: input.model,
        inputTokens: input.inputTokens ?? 0,
        outputTokens: input.outputTokens ?? 0,
        success: input.success,
      },
    });
  }

  list(organizationId: string) {
    return this.prisma.aiRun.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}