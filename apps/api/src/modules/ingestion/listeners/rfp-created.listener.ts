import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Queue } from 'bullmq';
import { Events } from '../../../common/events/events';
import { JobNames, QUEUE_PARSE } from '../../../infra/queue/queue.constants';

@Injectable()
export class RfpCreatedListener {
  constructor(@InjectQueue(QUEUE_PARSE) private readonly queue: Queue) {}

  @OnEvent(Events.RfpCreated)
  handle(payload: { rfpId: string; organizationId: string }) {
    return this.queue.add(JobNames.ParseRfp, payload, { attempts: 3 });
  }
}