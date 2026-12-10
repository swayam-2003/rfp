import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Events } from '../../common/events/events';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  log(
    organizationId: string,
    entityType: string,
    entityId: string,
    action: string,
    payload: Record<string, unknown> = {},
  ) {
    return this.prisma.activityLog.create({
      data: {
        organizationId,
        entityType,
        entityId,
        action,
        payload: payload as never,
      },
    });
  }

  activity(organizationId: string, entityType: string, entityId: string) {
    return this.prisma.activityLog.findMany({
      where: { organizationId, entityType, entityId },
      orderBy: { createdAt: 'desc' },
    });
  }

  @OnEvent(Events.RfpStageChanged)
  onStageChange(payload: {
    organizationId: string;
    rfpId: string;
    stage: string;
  }) {
    return this.log(
      payload.organizationId,
      'rfp',
      payload.rfpId,
      'stage-changed',
      { stage: payload.stage },
    );
  }

  @OnEvent(Events.RfpCreated)
  onRfpCreated(payload: { organizationId: string; rfpId: string }) {
    return this.log(payload.organizationId, 'rfp', payload.rfpId, 'created');
  }
}