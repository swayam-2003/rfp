import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  list(questionId: string) {
    return this.prisma.comment.findMany({
      where: { questionId },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { id: true, name: true, email: true } } },
    });
  }

  async create(
    questionId: string,
    authorId: string,
    body: string,
    organizationId: string,
  ) {
    const comment = await this.prisma.comment.create({
      data: { questionId, authorId, body },
    });
    const mentions = body.match(/@([a-zA-Z0-9._-]+)/g) ?? [];
    for (const mention of mentions) {
      const email = mention.slice(1);
      const user = await this.prisma.user.findFirst({
        where: { organizationId, email },
      });
      if (user) {
        await this.notifications.create({
          organizationId,
          userId: user.id,
          type: 'SYSTEM',
          title: 'You were mentioned',
          body,
        });
      }
    }
    return comment;
  }
}