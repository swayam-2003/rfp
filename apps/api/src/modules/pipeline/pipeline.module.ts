import { Module } from '@nestjs/common';
import { PipelineController, RfpPipelineController } from './pipeline.controller';
import { PipelineService } from './pipeline.service';

@Module({
  controllers: [PipelineController, RfpPipelineController],
  providers: [PipelineService],
  exports: [PipelineService],
})
export class PipelineModule {}