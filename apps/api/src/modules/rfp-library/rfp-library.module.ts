import { Module } from '@nestjs/common';
import { RfpLibraryController } from './rfp-library.controller';
import { RfpLibraryService } from './rfp-library.service';

@Module({
  controllers: [RfpLibraryController],
  providers: [RfpLibraryService],
  exports: [RfpLibraryService],
})
export class RfpLibraryModule {}