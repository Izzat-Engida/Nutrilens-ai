import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { ImageStorage } from './image-storage.js';

/**
 * Photos on local disk, one folder per user: `<UPLOAD_DIR>/<userId>/<uuid>.<ext>`.
 * File names are random, never taken from the upload.
 */
@Injectable()
export class LocalImageStorage extends ImageStorage {
  private readonly root: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.root = config.get('UPLOAD_DIR', { infer: true });
  }

  async save(userId: number, image: Buffer, extension: string) {
    const key = join(String(userId), `${randomUUID()}.${extension}`);
    await mkdir(join(this.root, String(userId)), { recursive: true });
    await writeFile(join(this.root, key), image);
    return key;
  }

  read(key: string) {
    return readFile(join(this.root, key));
  }

  async remove(key: string) {
    await rm(join(this.root, key), { force: true });
  }

  async removeUserImages(userId: number) {
    await rm(join(this.root, String(userId)), { recursive: true, force: true });
  }
}
