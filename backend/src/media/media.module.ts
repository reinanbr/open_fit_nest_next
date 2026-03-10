import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { MediaProcessor } from './media.processor';
import { StorageService } from './storage.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'media-processing',
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: false,
      },
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService, MediaProcessor, StorageService],
  exports: [MediaService, StorageService],
})
export class MediaModule {}
