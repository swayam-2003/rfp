export abstract class MailPort {
  abstract send(to: string, subject: string, html: string): Promise<void>;
}