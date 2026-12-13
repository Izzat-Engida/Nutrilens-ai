import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  DataSource,
  type FindOptionsWhere,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { Clock } from '../time/clock.js';
import { localDate } from '../time/local-date.js';
import { TimeZoneService } from '../time/time-zone.service.js';
import type { User } from '../users/user.entity.js';
import type {
  CreateMealDto,
  MealsQueryDto,
  UpdateMealDto,
} from './dto/meal.dto.js';
import { MealItem } from './meal-item.entity.js';
import { toItemRow, toMealResponse } from './meal.mapper.js';
import { Meal } from './meal.entity.js';

const notFound = () => new NotFoundException('Meal not found.');

/**
 * A user's meals. Every query is scoped by the owner in its WHERE, so another
 * user's meal is simply "not found" (404, never 403, so ids don't leak).
 */
@Injectable()
export class MealsService {
  constructor(
    @InjectRepository(Meal) private readonly meals: Repository<Meal>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly clock: Clock,
    private readonly timeZones: TimeZoneService,
  ) {}

  /** Newest first. `date` wins over `from`/`to`; no filter lists every meal. */
  async list(userId: number, query: MealsQueryDto) {
    const where: FindOptionsWhere<Meal> = { userId };
    if (query.date) where.localDate = query.date;
    else if (query.from && query.to)
      where.localDate = Between(query.from, query.to);
    else if (query.from) where.localDate = MoreThanOrEqual(query.from);
    else if (query.to) where.localDate = LessThanOrEqual(query.to);

    const meals = await this.meals.find({
      where,
      relations: { items: true },
      order: { consumedAt: 'DESC', id: 'DESC' },
    });
    return meals.map(toMealResponse);
  }

  async get(userId: number, id: number) {
    return toMealResponse(await this.findOwned(userId, id));
  }

  async create(user: User, body: CreateMealDto, clientTimeZone: string | null) {
    const consumedAt = body.consumed_at
      ? new Date(body.consumed_at)
      : this.clock.now();
    const timeZone = this.timeZones.resolve(clientTimeZone, user);

    const id = await this.dataSource.transaction(async (manager) => {
      const { id } = await manager.getRepository(Meal).save(
        manager.getRepository(Meal).create({
          userId: user.id,
          mealType: body.meal_type,
          consumedAt,
          localDate: localDate(consumedAt, timeZone),
          notes: body.notes ?? '',
        }),
      );
      await manager
        .getRepository(MealItem)
        .insert(body.items.map((item) => toItemRow(id, item)));
      return id;
    });
    return this.get(user.id, id);
  }

  /** Changes only what was sent; `items` replaces the whole list. */
  async update(
    user: User,
    id: number,
    body: UpdateMealDto,
    clientTimeZone: string | null,
  ) {
    await this.dataSource.transaction(async (manager) => {
      const changes: Partial<Meal> = { updatedAt: this.clock.now() };
      if (body.meal_type !== undefined) changes.mealType = body.meal_type;
      if (body.notes !== undefined) changes.notes = body.notes;
      if (body.consumed_at !== undefined) {
        changes.consumedAt = new Date(body.consumed_at);
        changes.localDate = localDate(
          changes.consumedAt,
          this.timeZones.resolve(clientTimeZone, user),
        );
      }

      // One UPDATE … WHERE id AND user_id: a meal that isn't the user's (or is gone) changes nothing.
      const result = await manager
        .getRepository(Meal)
        .update({ id, userId: user.id }, changes);
      if (!result.affected) throw notFound();

      if (body.items !== undefined) {
        const items = manager.getRepository(MealItem);
        await items.delete({ mealId: id });
        await items.insert(body.items.map((item) => toItemRow(id, item)));
      }
    });
    return this.get(user.id, id);
  }

  /** Items go with the meal (ON DELETE CASCADE). */
  async remove(userId: number, id: number) {
    const result = await this.meals.delete({ id, userId });
    if (!result.affected) throw notFound();
  }

  private async findOwned(userId: number, id: number) {
    const meal = await this.meals.findOne({
      where: { id, userId },
      relations: { items: true },
    });
    if (!meal) throw notFound();
    return meal;
  }
}
