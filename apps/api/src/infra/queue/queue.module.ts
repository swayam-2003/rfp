import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';
import { QUEUE_DOCUMENT, QUEUE_EXTRACT, QUEUE_PARSE } from './queue.constants';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        connection: { url: config.redisUrl, maxRetriesPerRequest: null },
      }),
    }),
    BullModule.registerQueue(
      { name: QUEUE_PARSE },
      { name: QUEUE_EXTRACT },
      { name: QUEUE_DOCUMENT },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}