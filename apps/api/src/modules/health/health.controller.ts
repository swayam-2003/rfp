import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { AppConfigService } from '../../config/app-config.service';
import { PrismaService } from '../../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  @Public()
  @Get()
  async check() {
    let database: 'up' | 'down' = 'down';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'up';
    } catch {
      database = 'down';
    }

    let storage: 'up' | 'down' | 'skipped' = 'skipped';
    const provider = this.config.objectStorage.provider;
    if (provider === 'seaweedfs') {
      const filer = this.config.objectStorage.seaweed.filerUrl.replace(/\/$/, '');
      try {
        const response = await fetch(filer, { method: 'HEAD' });
        storage = response.ok || response.status === 404 ? 'up' : 'down';
      } catch {
        storage = 'down';
      }
    } else if (provider === 's3') {
      storage = 'up';
    }

    const status =
      database === 'up' && storage !== 'down' ? 'ok' : 'degraded';

    return { status, database, storage, storageProvider: provider };
  }
}