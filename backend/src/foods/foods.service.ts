import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { escapeLike, normalizeFoodName } from './food-names.js';
import { Food } from './food.entity.js';
import { toFoodDto } from './food.mapper.js';

/** The food table: search for pickers, and exact lookup for scans. */
@Injectable()
export class FoodsService {
  constructor(
    @InjectRepository(Food) private readonly foods: Repository<Food>,
  ) {}

  /**
   * Foods whose name or an alias contains the query, Ethiopian dishes first.
   * An empty query lists Ethiopian staples (what the app's picker shows first).
   */
  async search(query: string | undefined, limit: number) {
    const key = normalizeFoodName(query ?? '');
    const qb = this.foods
      .createQueryBuilder('food')
      .orderBy('food.is_ethiopian', 'DESC')
      .addOrderBy('food.name', 'ASC')
      .take(limit);
    if (key) {
      const pattern = `%${escapeLike(key)}%`;
      qb.where(
        "(LOWER(food.name) LIKE :pattern ESCAPE '\\' OR food.aliases LIKE :pattern ESCAPE '\\')",
        { pattern },
      );
    } else {
      qb.where('food.is_ethiopian = :yes', { yes: true });
    }
    return (await qb.getMany()).map(toFoodDto);
  }

  /** The food a scan label or picked name refers to, by name or alias; null if unknown. */
  async findByLabel(label: string) {
    const key = normalizeFoodName(label);
    if (!key) return null;
    return (
      this.foods
        .createQueryBuilder('food')
        .where('LOWER(food.name) = :key', { key })
        // Aliases are stored normalized as a JSON array: match one whole element.
        .orWhere("food.aliases LIKE :element ESCAPE '\\'", {
          element: `%${escapeLike(JSON.stringify(key))}%`,
        })
        .getOne()
    );
  }

  /** Every food's name, so the recogniser can use the table's names. */
  async names() {
    const foods = await this.foods.find({
      select: { name: true },
      order: { name: 'ASC' },
    });
    return foods.map((food) => food.name);
  }

  /** Ethiopian foods, for the stand-in recogniser. */
  ethiopianFoods() {
    return this.foods.find({
      where: { isEthiopian: true },
      order: { id: 'ASC' },
    });
  }
}
