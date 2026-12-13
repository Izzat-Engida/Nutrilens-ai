import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, Repository } from 'typeorm';
import { isUniqueViolation } from '../common/database-errors.js';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { Profile } from '../profile/profile.entity.js';
import { recordTargets } from '../profile/target-history.js';
import { Clock } from '../time/clock.js';
import { TimeZoneService } from '../time/time-zone.service.js';
import type { User } from '../users/user.entity.js';
import type {
  CreateWeightEntryDto,
  UpdateWeightEntryDto,
} from './dto/weight-entry.dto.js';
import { WeightEntry } from './weight-entry.entity.js';
import { toWeightEntryDto, toWeightProgress } from './weight-progress.js';

const notFound = () => new NotFoundException('Entry not found.');
const futureDay = () =>
  new ValidationFailedException({
    date: ['You can’t log a weight for a future day.'],
  });

/**
 * Weigh-ins, one per day. After every change the profile's weight is set to
 * the newest weigh-in, so daily targets follow the user's current weight.
 */
@Injectable()
export class TrackingService {
  constructor(
    @InjectRepository(WeightEntry)
    private readonly entries: Repository<WeightEntry>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly clock: Clock,
    private readonly timeZones: TimeZoneService,
  ) {}

  /** Newest first. */
  async list(userId: number) {
    const entries = await this.entries.find({
      where: { userId },
      order: { date: 'DESC' },
    });
    return entries.map(toWeightEntryDto);
  }

  /** Logging again for a day replaces that day's weight (same entry, new time). */
  async create(
    user: User,
    body: CreateWeightEntryDto,
    clientTimeZone: string | null,
  ) {
    const today = this.today(user, clientTimeZone);
    const date = body.date ?? today;
    if (date > today) throw futureDay();

    const entry = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(WeightEntry);
      await repo.upsert(
        {
          userId: user.id,
          date,
          weightKg: body.weight_kg,
          createdAt: this.clock.now(),
        },
        ['userId', 'date'],
      );
      await this.syncProfileWeight(manager, user.id, today);
      return repo.findOneByOrFail({ userId: user.id, date });
    });
    return toWeightEntryDto(entry);
  }

  async update(
    user: User,
    id: number,
    body: UpdateWeightEntryDto,
    clientTimeZone: string | null,
  ) {
    const today = this.today(user, clientTimeZone);
    if (body.date !== undefined && body.date > today) {
      throw futureDay();
    }
    const changes: Partial<WeightEntry> = {};
    if (body.weight_kg !== undefined) changes.weightKg = body.weight_kg;
    if (body.date !== undefined) changes.date = body.date;

    try {
      const entry = await this.dataSource.transaction(async (manager) => {
        const repo = manager.getRepository(WeightEntry);
        if (Object.keys(changes).length > 0) {
          const result = await repo.update({ id, userId: user.id }, changes);
          if (!result.affected) throw notFound();
          await this.syncProfileWeight(manager, user.id, today);
        }
        const found = await repo.findOneBy({ id, userId: user.id });
        if (!found) throw notFound();
        return found;
      });
      return toWeightEntryDto(entry);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ValidationFailedException({
          date: [
            'You already logged a weight for that day. Edit that one instead.',
          ],
        });
      }
      throw error;
    }
  }

  async remove(user: User, id: number, clientTimeZone: string | null) {
    const userId = user.id;
    const today = this.today(user, clientTimeZone);
    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(WeightEntry)
        .delete({ id, userId });
      if (!result.affected) throw notFound();
      await this.syncProfileWeight(manager, userId, today);
    });
  }

  async progress(userId: number) {
    const [entries, profile] = await Promise.all([
      this.entries.find({ where: { userId }, order: { date: 'ASC' } }),
      this.profiles.findOneBy({ userId }),
    ]);
    return toWeightProgress(entries, profile);
  }

  /**
   * Profile weight = newest weigh-in, and the targets that follow from it
   * apply from today. Nothing to do without a profile or weigh-ins.
   */
  private async syncProfileWeight(
    manager: EntityManager,
    userId: number,
    today: string,
  ) {
    const latest = await manager
      .getRepository(WeightEntry)
      .findOne({ where: { userId }, order: { date: 'DESC' } });
    const profiles = manager.getRepository(Profile);
    const before = await profiles.findOneBy({ userId });
    if (!latest || !before || before.weightKg === latest.weightKg) return;
    await profiles.update({ userId }, { weightKg: latest.weightKg });
    await recordTargets(manager, userId, today, before);
  }

  private today(user: User, clientTimeZone: string | null) {
    return this.timeZones.today(this.timeZones.resolve(clientTimeZone, user));
  }
}
