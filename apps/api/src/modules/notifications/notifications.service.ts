import { Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { MailPort } from '../../infra/mail/mail.port';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailPort,
  ) {}

  list(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  markRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
  }

  async create(input: {
    organizationId: string;
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
  }) {
    const row = await this.prisma.notification.create({ data: input });
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (user) {
      await this.mail.send(user.email, input.title, input.body);
    }
    return row;
  }
}