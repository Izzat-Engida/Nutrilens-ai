import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { StorageDisk } from '@nestjs/storage';
import { ImageStorage } from './image-storage.js';

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Photos on the configured disk (local folder or S3 bucket), one prefix per
 * user: `<userId>/<uuid>.<ext>`. Keys are random, never taken from the upload.
 */
@Injectable()
export class DiskImageStorage extends ImageStorage {
  constructor(private readonly disk: StorageDisk) {
    super();
  }

  async save(userId: number, image: Buffer, extension: string) {
    const key = `${userId}/${randomUUID()}.${extension}`;
    await this.disk.put(key, image, { contentType: CONTENT_TYPES[extension] });
    return key;
  }

  read(key: string) {
    return this.disk.getBuffer(key);
  }

  async remove(key: string) {
    await this.disk.delete(key);
  }

  async removeUserImages(userId: number) {
    const keys: string[] = [];
    for await (const entry of this.disk.listAll({ prefix: `${userId}/` })) {
      keys.push(entry.key);
    }
    if (keys.length > 0) await this.disk.delete(keys);
  }
}
