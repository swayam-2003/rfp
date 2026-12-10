import { Injectable, Logger } from '@nestjs/common';
import { MailPort } from './mail.port';

@Injectable()
export class NoopMail extends MailPort {
  private readonly logger = new Logger(NoopMail.name);

  async send(to: string, subject: string, html: string): Promise<void> {
    this.logger.debug(`Mail to=${to} subject=${subject} len=${html.length}`);
  }
}