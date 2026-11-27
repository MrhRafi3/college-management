import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module.js';
import { NoticesController } from './notices.controller.js';
import { NoticesService } from './notices.service.js';

@Module({
  imports: [StorageModule],
  controllers: [NoticesController],
  providers: [NoticesService],
})
export class NoticesModule {}
