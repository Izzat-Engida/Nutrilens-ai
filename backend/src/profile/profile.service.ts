import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, Repository } from 'typeorm';
import { TimeZoneService } from '../time/time-zone.service.js';
import { WeightEntry } from '../tracking/weight-entry.entity.js';
import type { User } from '../users/user.entity.js';
import type { CreateProfileDto, UpdateProfileDto } from './dto/profile.dto.js';
import { Profile } from './profile.entity.js';
import { toProfileColumns, toProfileDto } from './profile.mapper.js';
import { recordTargets } from './target-history.js';

const notFound = () => new NotFoundException('Profile not found.');

/**
 * The onboarding profile. Saving a weight here also records it as today's
 * weigh-in (in the user's time zone), so the weight chart starts at sign-up
 * and follows later changes, as in the app's mock.
 */
@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly timeZones: TimeZoneService,
  ) {}

  /** 404 until onboarding is done: the app uses it to send new users to onboarding. */
  async get(userId: number) {
    const profile = await this.profiles.findOneBy({ userId });
    if (!profile) throw notFound();
    return toProfileDto(profile);
  }

  /** Onboarding: creates the profile, or replaces it if onboarding runs again. */
  async create(
    user: User,
    body: CreateProfileDto,
    clientTimeZone: string | null,
  ) {
    const today = this.today(user, clientTimeZone);
    const profile = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Profile);
      const before = await repo.findOneBy({ userId: user.id });
      await repo.upsert({ userId: user.id, ...toProfileColumns(body) }, [
        'userId',
      ]);
      await this.recordWeight(manager, user.id, body.weight_kg, today);
      await recordTargets(manager, user.id, today, before);
      return repo.findOneByOrFail({ userId: user.id });
    });
    return { message: 'Profile saved', profile: toProfileDto(profile) };
  }

  /** Changes only the fields sent. A new weight becomes today's weigh-in. */
  async update(
    user: User,
    body: UpdateProfileDto,
    clientTimeZone: string | null,
  ) {
    const changes = toProfileColumns(body);
    const today = this.today(user, clientTimeZone);
    const profile = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Profile);
      const current = await repo.findOneBy({ userId: user.id });
      if (!current) throw notFound();
      if (Object.keys(changes).length === 0) return current;

      await repo.update({ userId: user.id }, changes);
      if (
        changes.weightKg !== undefined &&
        changes.weightKg !== current.weightKg
      ) {
        await this.recordWeight(manager, user.id, changes.weightKg, today);
      }
      await recordTargets(manager, user.id, today, current);
      return repo.findOneByOrFail({ userId: user.id });
    });
    return { message: 'Profile saved', profile: toProfileDto(profile) };
  }

  private today(user: User, clientTimeZone: string | null) {
    return this.timeZones.today(this.timeZones.resolve(clientTimeZone, user));
  }

  /** One weigh-in per day: a second one the same day replaces the first. */
  private async recordWeight(
    manager: EntityManager,
    userId: number,
    weightKg: number,
    date: string,
  ) {
    await manager
      .getRepository(WeightEntry)
      .upsert({ userId, date, weightKg }, ['userId', 'date']);
  }
}
