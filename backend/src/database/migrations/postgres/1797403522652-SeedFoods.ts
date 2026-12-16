import type { MigrationInterface, QueryRunner } from 'typeorm';
import { FOODS } from '../sqlite/1796900343216-SeedFoods.js';

/**
 * The starting food table, the same rows as the SQLite seed (is_ethiopian
 * becomes a real boolean). Later changes to the food list go in new migrations.
 */
export class SeedFoods1797403522652 implements MigrationInterface {
  name = 'SeedFoods1797403522652';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const food of FOODS) {
      await queryRunner.query(
        `INSERT INTO "foods" ("name", "aliases", "serving_grams", "calories", "protein", "carbs", "fat", "is_ethiopian") VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          food.name,
          food.aliases,
          food.serving_grams,
          food.calories,
          food.protein,
          food.carbs,
          food.fat,
          food.is_ethiopian === 1,
        ],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "foods" WHERE "name" = ANY($1)`, [
      FOODS.map((food) => food.name),
    ]);
  }
}
