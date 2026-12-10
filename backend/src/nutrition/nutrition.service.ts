import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { MealItem } from '../meals/meal-item.entity.js';
import { dailyTargetsFor } from '../profile/daily-targets.js';
import { Profile } from '../profile/profile.entity.js';
import { addDays, daysInRange } from '../time/local-date.js';
import { TimeZoneService } from '../time/time-zone.service.js';
import type { User } from '../users/user.entity.js';
import {
  type DayTotals,
  EMPTY_TOTALS,
  toDailyNutrition,
} from './daily-nutrition.js';

/** The most days one history request covers (a year, leap years included). */
export const MAX_HISTORY_DAYS = 366;

/**
 * Daily totals against the user's targets. Nothing is stored: totals are
 * summed from meal items per local day, so editing a meal is reflected at once.
 * Targets come from the current profile (defaults before onboarding) and apply
 * to past days too, as in the app's mock.
 */
@Injectable()
export class NutritionService {
  constructor(
    @InjectRepository(MealItem) private readonly items: Repository<MealItem>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    private readonly timeZones: TimeZoneService,
  ) {}

  async daily(
    user: User,
    date: string | undefined,
    clientTimeZone: string | null,
  ) {
    const day = date ?? this.today(user, clientTimeZone);
    const [result] = await this.range(user.id, day, day);
    return result;
  }

  /** One entry per day, oldest first. Defaults to the last 7 days including today. */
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
    return this.range(user.id, start, end);
  }

  private async range(userId: number, from: string, to: string) {
    const [goals, totals] = await Promise.all([
      this.goals(userId),
      this.totalsByDay(userId, from, to),
    ]);
    const result = [];
    for (let day = from; day <= to; day = addDays(day, 1)) {
      result.push(
        toDailyNutrition(day, goals, totals.get(day) ?? EMPTY_TOTALS),
      );
    }
    return result;
  }

  private async goals(userId: number) {
    const profile = await this.profiles.findOneBy({ userId });
    return dailyTargetsFor(
      profile && {
        goal: profile.goal,
        gender: profile.gender,
        age: profile.age,
        height_cm: profile.heightCm,
        weight_kg: profile.weightKg,
        activity_level: profile.activityLevel,
        pace: profile.pace,
      },
    );
  }

  /** One grouped query for the whole range, not one per day. */
  private async totalsByDay(userId: number, from: string, to: string) {
    const rows = await this.items
      .createQueryBuilder('item')
      .innerJoin('item.meal', 'meal')
      .select('meal.local_date', 'day')
      .addSelect('SUM(item.calories)', 'calories')
      .addSelect('SUM(item.protein)', 'protein')
      .addSelect('SUM(item.carbohydrates)', 'carbs')
      .addSelect('SUM(item.fat)', 'fat')
      .where('meal.user_id = :userId', { userId })
      .andWhere('meal.local_date BETWEEN :from AND :to', { from, to })
      .groupBy('meal.local_date')
      .getRawMany<
        { day: string } & Record<keyof DayTotals, number | string | null>
      >();

    return new Map<string, DayTotals>(
      rows.map((row) => [
        row.day,
        {
          calories: Number(row.calories ?? 0),
          protein: Number(row.protein ?? 0),
          carbs: Number(row.carbs ?? 0),
          fat: Number(row.fat ?? 0),
        },
      ]),
    );
  }

  private today(user: User, clientTimeZone: string | null) {
    return this.timeZones.today(this.timeZones.resolve(clientTimeZone, user));
  }
}
