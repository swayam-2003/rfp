import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { SearchModule } from '../search/search.module';
import { KnowledgeHubController } from './knowledge-hub.controller';
import { KnowledgeHubService } from './knowledge-hub.service';

@Module({
  imports: [AiModule, SearchModule],
  controllers: [KnowledgeHubController],
  providers: [KnowledgeHubService],
  exports: [KnowledgeHubService],
})
export class KnowledgeHubModule {}