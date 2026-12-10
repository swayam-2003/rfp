import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

@Module({
  imports: [AiModule],
  controllers: [AuditController],
  providers: [AuditService],
})
export class AuditModule {}