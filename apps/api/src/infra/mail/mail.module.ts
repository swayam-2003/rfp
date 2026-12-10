import { Module } from '@nestjs/common';
import { MailPort } from './mail.port';
import { NoopMail } from './noop-mail';

@Module({
  providers: [{ provide: MailPort, useClass: NoopMail }],
  exports: [MailPort],
})
export class MailModule {}