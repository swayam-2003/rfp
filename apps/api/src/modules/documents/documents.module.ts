import { Module } from '@nestjs/common';
import { StorageModule } from '../../infra/storage/storage.module';
import { QueueModule } from '../../infra/queue/queue.module';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [StorageModule, QueueModule],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}