import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { ParseStatus } from '@prisma/client';
import { JobNames, QUEUE_EXTRACT, QUEUE_PARSE } from '../../../infra/queue/queue.constants';
import { PrismaService } from '../../../database/prisma.service';
import { FileStoragePort } from '../../../infra/storage/file-storage.port';

@Processor(QUEUE_PARSE)
export class ParseProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    @InjectQueue(QUEUE_EXTRACT) private readonly extractQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<{ rfpId: string; organizationId: string }>) {
    await this.prisma.rfp.update({
      where: { id: job.data.rfpId },
      data: { parseStatus: ParseStatus.PARSING },
    });
    const files = await this.prisma.rfpFile.findMany({
      where: { rfpId: job.data.rfpId },
    });
    const texts: string[] = [];
    for (const file of files) {
      const buf = await this.storage.get(file.key);
      texts.push(buf.toString('utf8').slice(0, 8000));
    }
    await this.extractQueue.add(JobNames.ExtractQuestions, {
      ...job.data,
      text: texts.join('\n'),
    });
  }
}