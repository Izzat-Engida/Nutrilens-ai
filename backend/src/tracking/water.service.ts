import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, Repository } from 'typeorm';
import { isUniqueViolation } from '../common/database-errors.js';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { Profile } from '../profile/profile.entity.js';
import { addDays, daysInRange } from '../time/local-date.js';
import { TimeZoneService } from '../time/time-zone.service.js';
import type { User } from '../users/user.entity.js';
import { WaterDay } from './water-day.entity.js';

/** One tap in the app: a glass. */
export const GLASS_ML = 250;
/** A day's total never goes past this (a typo guard, not advice). */
const MAX_DAY_ML = 10_000;
const DEFAULT_GOAL_ML = 2_000;
/** The most days one history request covers (as for nutrition history). */
const MAX_HISTORY_DAYS = 366;

/**
 * About 35 ml per kg of body weight, rounded to whole glasses and kept
 * between 1.5 and 4 L; 2 L until the user has a weight.
 */
export const waterGoalMl = (weightKg: number | null | undefined) => {
  if (!weightKg || weightKg <= 0) return DEFAULT_GOAL_ML;
  const glasses = Math.round((weightKg * 35) / GLASS_ML);
  return Math.min(4_000, Math.max(1_500, glasses * GLASS_ML));
};

export interface WaterDayDto {
  date: string;
  total_ml: number;
  goal_ml: number;
  glass_ml: number;
}

/** Water drunk per local day: read a day, add or take back for today. */
@Injectable()
export class WaterService {
  constructor(
    @InjectRepository(WaterDay) private readonly days: Repository<WaterDay>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly timeZones: TimeZoneService,
  ) {}

  async get(
    user: User,
    date: string | undefined,
    clientTimeZone: string | null,
  ) {
    const today = this.today(user, clientTimeZone);
    const day = date ?? today;
    if (day > today) {
      throw new ValidationFailedException({
        date: ['That day hasn’t happened yet.'],
      });
    }
    const row = await this.days.findOneBy({ userId: user.id, date: day });
    return this.toDto(user.id, day, row?.totalMl ?? 0);
  }

  /**
   * One entry per day from `from` to `to` (oldest first), days without water
   * included as 0. Defaults to the last 7 days. The goal is today's goal.
   */
  async history(
    user: User,
    from: string | undefined,
    to: string | undefined,
    clientTimeZone: string | null,
  ) {
    const end = to ?? this.today(user, clientTimeZone);
    const start = from ?? addDays(end, -6);
    const days = daysInRange(start, end);
    if (days < 1) {
      throw new ValidationFailedException({
        from: ['Start date must be on or before the end date.'],
      });
    }
    if (days > MAX_HISTORY_DAYS) {
      throw new ValidationFailedException({
        from: [`Choose a range of up to ${MAX_HISTORY_DAYS} days.`],
      });
    }
    const [rows, goal] = await Promise.all([
      this.days.findBy({ userId: user.id, date: Between(start, end) }),
      this.goal(user.id),
    ]);
    const totals = new Map(rows.map((row) => [row.date, row.totalMl]));
    const result: WaterDayDto[] = [];
    for (let day = start; day <= end; day = addDays(day, 1)) {
      result.push({
        date: day,
        total_ml: totals.get(day) ?? 0,
        goal_ml: goal,
        glass_ml: GLASS_ML,
      });
    }
    return result;
  }

  /** Adds `amountMl` (negative takes back) to today's total, never below 0. */
  async add(user: User, amountMl: number, clientTimeZone: string | null) {
    const date = this.today(user, clientTimeZone);
    const change = async () =>
      this.dataSource.transaction(async (manager) => {
        const repo = manager.getRepository(WaterDay);
        const row = await repo.findOneBy({ userId: user.id, date });
        const total = Math.min(
          MAX_DAY_ML,
          Math.max(0, (row?.totalMl ?? 0) + amountMl),
        );
        if (row) await repo.update({ id: row.id }, { totalMl: total });
        else await repo.insert({ userId: user.id, date, totalMl: total });
        return total;
      });
    let total: number;
    try {
      total = await change();
    } catch (error) {
      // Two first taps of the day at once: the other one created the row.
      if (!isUniqueViolation(error)) throw error;
      total = await change();
    }
    return this.toDto(user.id, date, total);
  }

  private async toDto(
    userId: number,
    date: string,
    totalMl: number,
  ): Promise<WaterDayDto> {
    return {
      date,
      total_ml: totalMl,
      goal_ml: await this.goal(userId),
      glass_ml: GLASS_ML,
    };
  }

  /** The user's own goal if they set one, else the one worked out from weight. */
  private async goal(userId: number) {
    const profile = await this.profiles.findOneBy({ userId });
    return profile?.waterGoalMl ?? waterGoalMl(profile?.weightKg);
  }

  private today(user: User, clientTimeZone: string | null) {
    return this.timeZones.today(this.timeZones.resolve(clientTimeZone, user));
  }
}
