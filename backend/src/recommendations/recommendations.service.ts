import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { MealItem } from '../meals/meal-item.entity.js';
import { Meal } from '../meals/meal.entity.js';
import { NutritionService } from '../nutrition/nutrition.service.js';
import { Profile } from '../profile/profile.entity.js';
import { Clock } from '../time/clock.js';
import { addDays } from '../time/local-date.js';
import { TimeZoneService } from '../time/time-zone.service.js';
import { WeightEntry } from '../tracking/weight-entry.entity.js';
import type { User } from '../users/user.entity.js';
import {
  RecommendationEngine,
  type TipSnapshot,
} from './recommendation-engine.js';
import { Recommendation } from './recommendation.entity.js';

export interface RecommendationDto {
  id: number;
  type: string;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  is_read: boolean;
  created_at: string;
  expires_at: string | null;
}

const toDto = (tip: Recommendation): RecommendationDto => ({
  id: tip.id,
  type: tip.type,
  title: tip.title,
  message: tip.message,
  priority: tip.priority as RecommendationDto['priority'],
  is_read: tip.isRead,
  created_at: tip.createdAt.toISOString(),
  expires_at: tip.expiresAt ? tip.expiresAt.toISOString() : null,
});

/** Tips from the user's own logs, generated on demand (the Progress screen's refresh). */
@Injectable()
export class RecommendationsService {
  constructor(
    @InjectRepository(Recommendation)
    private readonly tips: Repository<Recommendation>,
    @InjectRepository(Meal) private readonly meals: Repository<Meal>,
    @InjectRepository(MealItem) private readonly items: Repository<MealItem>,
    @InjectRepository(WeightEntry)
    private readonly weights: Repository<WeightEntry>,
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly nutrition: NutritionService,
    private readonly engine: RecommendationEngine,
    private readonly timeZones: TimeZoneService,
    private readonly clock: Clock,
  ) {}

  /** Newest first (in the order generated within a batch); expired tips are left out. */
  async list(userId: number) {
    const now = this.clock.now();
    const tips = await this.tips.find({
      where: [
        { userId, expiresAt: IsNull() },
        { userId, expiresAt: MoreThan(now) },
      ],
      order: { createdAt: 'DESC', id: 'ASC' },
    });
    return tips.map(toDto);
  }

  /** Replaces the user's tips with fresh ones. */
  async generate(user: User, clientTimeZone: string | null) {
    const snapshot = await this.snapshot(user, clientTimeZone);
    const drafts = await this.engine.generate(snapshot);
    const createdAt = this.clock.now();

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Recommendation);
      await repo.delete({ userId: user.id });
      if (drafts.length > 0) {
        await repo.insert(
          drafts.map((draft) => ({
            ...draft,
            userId: user.id,
            isRead: false,
            expiresAt: null,
            createdAt,
          })),
        );
      }
    });
    return this.list(user.id);
  }

  async markRead(userId: number, id: number, isRead: boolean) {
    const result = await this.tips.update({ id, userId }, { isRead });
    if (!result.affected) throw new NotFoundException('Tip not found.');
    return toDto(await this.tips.findOneByOrFail({ id, userId }));
  }

  private async snapshot(
    user: User,
    clientTimeZone: string | null,
  ): Promise<TipSnapshot> {
    const timeZone = this.timeZones.resolve(clientTimeZone, user);
    const today = this.timeZones.today(timeZone);
    const monthAgo = addDays(today, -29);

    const [daily, mealsToday, byType, loggedDays, weighIns, profile, foods] =
      await Promise.all([
        this.nutrition.daily(user, today, clientTimeZone),
        this.meals.countBy({ userId: user.id, localDate: today }),
        this.items
          .createQueryBuilder('item')
          .innerJoin('item.meal', 'meal')
          .select('meal.meal_type', 'mealType')
          .addSelect('SUM(item.calories)', 'calories')
          .where('meal.user_id = :userId', { userId: user.id })
          .andWhere('meal.local_date BETWEEN :from AND :to', {
            from: monthAgo,
            to: today,
          })
          .groupBy('meal.meal_type')
          .getRawMany<{ mealType: string; calories: number | string }>(),
        this.meals
          .createQueryBuilder('meal')
          .select('COUNT(DISTINCT meal.local_date)', 'days')
          .where('meal.user_id = :userId', { userId: user.id })
          .andWhere('meal.local_date BETWEEN :from AND :to', {
            from: monthAgo,
            to: today,
          })
          .getRawOne<{ days: number | string }>(),
        this.weights.find({
          where: { userId: user.id, date: Between(addDays(today, -30), today) },
          order: { date: 'ASC' },
        }),
        this.profiles.findOneBy({ userId: user.id }),
        this.items
          .createQueryBuilder('item')
          .innerJoin('item.meal', 'meal')
          .select('item.food_name', 'name')
          .addSelect('COUNT(*)', 'times')
          .where('meal.user_id = :userId', { userId: user.id })
          .andWhere('meal.local_date BETWEEN :from AND :to', {
            from: monthAgo,
            to: today,
          })
          .groupBy('item.food_name')
          .orderBy('times', 'DESC')
          .limit(10)
          .getRawMany<{ name: string }>(),
      ]);

    return {
      today: daily,
      mealsToday,
      recent: {
        caloriesByMealType: Object.fromEntries(
          byType.map((row) => [row.mealType, Number(row.calories ?? 0)]),
        ),
        loggedDays: Number(loggedDays?.days ?? 0),
      },
      weighIns: weighIns.map((w) => ({ date: w.date, weightKg: w.weightKg })),
      goal: profile?.goal ?? null,
      targetWeightKg: profile?.targetWeightKg ?? null,
      recentFoods: foods.map((row) => row.name),
    };
  }
}
