import { Module } from '@nestjs/common';
import { ConfigModule, type ConfigType } from '@nestjs/config';
import { storageConfig } from '../config/storage.config.js';
import { FileValidationService } from './file-validation.service.js';
import { LocalDiskStorageProvider } from './local-disk-storage.provider.js';
import { S3StorageProvider } from './s3-storage.provider.js';
import { StorageController } from './storage.controller.js';
import { STORAGE_PROVIDER } from './storage.interface.js';

@Module({
  imports: [ConfigModule.forFeature(storageConfig)],
  controllers: [StorageController],
  providers: [
    FileValidationService,
    {
      provide: STORAGE_PROVIDER,
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) =>
        config.driver === 's3'
          ? new S3StorageProvider(config)
          : new LocalDiskStorageProvider(config),
    },
  ],
  exports: [STORAGE_PROVIDER, FileValidationService],
})
export class StorageModule {}
