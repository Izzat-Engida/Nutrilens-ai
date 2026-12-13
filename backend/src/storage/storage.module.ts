import { Module } from '@nestjs/common';
import { ImageStorage } from './image-storage.js';
import { LocalImageStorage } from './local-image-storage.js';

@Module({
  providers: [{ provide: ImageStorage, useClass: LocalImageStorage }],
  exports: [ImageStorage],
})
export class StorageModule {}
