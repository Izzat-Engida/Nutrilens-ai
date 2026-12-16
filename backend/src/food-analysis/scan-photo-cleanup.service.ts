import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, Not, Repository } from 'typeorm';
import { ImageStorage } from '../storage/image-storage.js';
import { Clock } from '../time/clock.js';
import { FoodAnalysis } from './food-analysis.entity.js';

/** Scan photos are kept this long, then deleted (the scan and its foods stay). */
export const SCAN_PHOTO_RETENTION_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

/**
 * Deletes scan photos older than SCAN_PHOTO_RETENTION_DAYS, once a day, so
 * storage stays small (production keeps them in a 1 GB database). The scan
 * keeps its foods and description; it just has no photo any more.
 */
@Injectable()
export class ScanPhotoCleanupService {
  private readonly logger = new Logger(ScanPhotoCleanupService.name);

  constructor(
    @InjectRepository(FoodAnalysis)
    private readonly analyses: Repository<FoodAnalysis>,
    private readonly images: ImageStorage,
    private readonly clock: Clock,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM, {
    name: 'scan-photo-cleanup',
    waitForCompletion: true,
  })
  async runDaily() {
    try {
      const removed = await this.removeOldPhotos();
      if (removed > 0) this.logger.log(`Deleted ${removed} old scan photos.`);
    } catch (error) {
      this.logger.error('Deleting old scan photos failed.', error);
    }
  }

  /** Deletes the photos of scans older than the retention period; returns how many. */
  async removeOldPhotos(): Promise<number> {
    const cutoff = new Date(
      this.clock.now().getTime() - SCAN_PHOTO_RETENTION_DAYS * DAY_MS,
    );
    let removed = 0;
    for (;;) {
      const batch = await this.analyses.find({
        select: { id: true, imagePath: true },
        where: { imagePath: Not(IsNull()), createdAt: LessThan(cutoff) },
        order: { id: 'ASC' },
        take: BATCH_SIZE,
      });
      if (batch.length === 0) return removed;
      for (const { id, imagePath } of batch) {
        // Photo first: if deleting it throws, the row still points at it and
        // the next run tries again. A photo already gone is not an error.
        await this.images.remove(imagePath!);
        await this.analyses.update({ id }, { imagePath: null });
        removed += 1;
      }
    }
  }
}
