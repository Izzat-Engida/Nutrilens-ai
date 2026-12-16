import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LocalDisk,
  S3Disk,
  StorageModule as NestStorageModule,
} from '@nestjs/storage';
import type { Env } from '../config/env.js';
import { DiskImageStorage } from './disk-image-storage.js';
import { ImageStorage } from './image-storage.js';

/**
 * Scan photos: a local folder (PHOTO_STORAGE=local, the default) or an
 * S3-compatible bucket (PHOTO_STORAGE=s3; production uses Neon's). The rest
 * of the app only sees ImageStorage.
 */
@Module({
  imports: [
    NestStorageModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        if (config.get('PHOTO_STORAGE', { infer: true }) === 's3') {
          return {
            default: 'photos',
            disks: {
              photos: new S3Disk({
                bucket: config.get('S3_BUCKET', { infer: true }),
                endpoint: config.get('AWS_ENDPOINT_URL_S3', { infer: true }),
                region: config.get('AWS_REGION', { infer: true }),
                forcePathStyle: config.get('S3_FORCE_PATH_STYLE', {
                  infer: true,
                }),
                credentials: {
                  accessKeyId: config.get('AWS_ACCESS_KEY_ID', {
                    infer: true,
                  })!,
                  secretAccessKey: config.get('AWS_SECRET_ACCESS_KEY', {
                    infer: true,
                  })!,
                },
              }),
            },
          };
        }
        return {
          default: 'photos',
          disks: {
            photos: new LocalDisk({
              root: config.get('UPLOAD_DIR', { infer: true }),
            }),
          },
        };
      },
    }),
  ],
  providers: [{ provide: ImageStorage, useClass: DiskImageStorage }],
  exports: [ImageStorage],
})
export class StorageModule {}
