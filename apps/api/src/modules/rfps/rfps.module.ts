import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { CategoriesModule } from '../categories/categories.module';
import { StorageModule } from '../../infra/storage/storage.module';
import { PrismaRfpRepository } from './repositories/prisma-rfp.repository';
import { RfpRepository } from './repositories/rfp.repository';
import { RfpsController } from './rfps.controller';
import { RfpsService } from './rfps.service';

@Module({
  imports: [CategoriesModule, StorageModule, AiModule],
  controllers: [RfpsController],
  providers: [
    RfpsService,
    { provide: RfpRepository, useClass: PrismaRfpRepository },
  ],
  exports: [RfpsService, RfpRepository],
})
export class RfpsModule {}