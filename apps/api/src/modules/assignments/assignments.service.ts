import { Injectable, NotFoundException } from '@nestjs/common';
import { AssignmentStatus } from '@prisma/client';
import { OnEvent } from '@nestjs/event-emitter';
import { Events } from '../../common/events/events';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  mine(assigneeId: string) {
    return this.prisma.assignment.findMany({
      where: { assigneeId, status: AssignmentStatus.OPEN },
      include: { question: true },
    });
  }

  assign(questionId: string, assigneeId: string, dueAt?: Date) {
    return this.prisma.assignment.create({
      data: { questionId, assigneeId, dueAt },
    });
  }

  bulkAssign(questionIds: string[], assigneeId: string) {
    return this.prisma.$transaction(
      questionIds.map((questionId) =>
        this.prisma.assignment.create({ data: { questionId, assigneeId } }),
      ),
    );
  }

  async complete(id: string) {
    const row = await this.prisma.assignment.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    return this.prisma.assignment.update({
      where: { id },
      data: { status: AssignmentStatus.COMPLETE },
    });
  }

  reassign(id: string, assigneeId: string) {
    return this.prisma.assignment.update({
      where: { id },
      data: {
        assigneeId,
        status: AssignmentStatus.REASSIGNED,
      },
    });
  }

  @OnEvent(Events.QuestionNeedsOwner)
  async autoRoute(payload: { rfpId: string; organizationId: string }) {
    const questions = await this.prisma.question.findMany({
      where: { rfpId: payload.rfpId, assigneeId: null },
      include: { rfp: true },
    });
    for (const q of questions) {
      const owner = await this.resolveOwner(
        payload.organizationId,
        q.rfp.categoryId,
        q.domainId,
      );
      if (!owner) {
        continue;
      }
      await this.prisma.question.update({
        where: { id: q.id },
        data: { assigneeId: owner },
      });
      await this.assign(q.id, owner);
      await this.notifications.create({
        organizationId: payload.organizationId,
        userId: owner,
        type: 'ASSIGNMENT',
        title: 'New question assigned',
        body: q.text.slice(0, 200),
      });
    }
  }

  private async resolveOwner(
    organizationId: string,
    categoryId: string,
    domainId?: string | null,
  ) {
    if (domainId) {
      const override = await this.prisma.categoryDomainOwner.findFirst({
        where: { categoryId, domainId },
      });
      if (override) {
        return override.ownerId;
      }
      const domain = await this.prisma.domain.findFirst({
        where: { id: domainId, organizationId },
      });
      return domain?.ownerId ?? domain?.backupOwnerId ?? null;
    }
    return null;
  }
}