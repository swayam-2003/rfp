import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { SearchModule } from '../search/search.module';
import { QueueModule } from '../../infra/queue/queue.module';
import { StorageModule } from '../../infra/storage/storage.module';
import { RfpCreatedListener } from './listeners/rfp-created.listener';
import { DocumentIngestProcessor } from './processors/document-ingest.processor';
import { ExtractProcessor } from './processors/extract.processor';
import { ParseProcessor } from './processors/parse.processor';

@Module({
  imports: [QueueModule, StorageModule, AiModule, SearchModule],
  providers: [
    RfpCreatedListener,
    ParseProcessor,
    ExtractProcessor,
    DocumentIngestProcessor,
  ],
})
export class IngestionModule {}