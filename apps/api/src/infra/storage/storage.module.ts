import { Module } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';
import { FileStoragePort } from './file-storage.port';
import { MemoryFileStorage } from './memory-file-storage';
import { ObjectPathBuilder } from './object-path.builder';
import { S3FileStorage } from './s3-file-storage';
import { SeaweedFsFileStorage } from './seaweedfs-file-storage';

@Module({
  providers: [
    ObjectPathBuilder,
    {
      provide: FileStoragePort,
      useFactory: (config: AppConfigService) => {
        if (config.env.NODE_ENV === 'test') {
          return new MemoryFileStorage();
        }
        if (config.objectStorage.provider === 'memory') {
          return new MemoryFileStorage();
        }
        if (config.objectStorage.provider === 's3') {
          return new S3FileStorage(config);
        }
        return new SeaweedFsFileStorage(config);
      },
      inject: [AppConfigService],
    },
  ],
  exports: [FileStoragePort, ObjectPathBuilder],
})
export class StorageModule {}