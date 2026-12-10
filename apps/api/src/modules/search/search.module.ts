import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { HybridSearchService } from './hybrid-search.service';
import { VectorStore } from './ports/vector.store';
import { SearchController } from './search.controller';
import { PgVectorStore } from './stores/pg-vector.store';

@Module({
  imports: [AiModule],
  controllers: [SearchController],
  providers: [
    HybridSearchService,
    { provide: VectorStore, useClass: PgVectorStore },
  ],
  exports: [HybridSearchService, VectorStore],
})
export class SearchModule {}