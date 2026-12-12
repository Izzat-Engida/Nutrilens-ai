import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Written by hand: the generator rebuilds `food_analyses` to add one nullable
 * column, which SQLite can do in place (and without touching the scan items
 * that reference the table).
 */
export class BarcodeProducts1797058190353 implements MigrationInterface {
  name = 'BarcodeProducts1797058190353';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "products" ("barcode" varchar(14) PRIMARY KEY NOT NULL, "name" varchar(100) NOT NULL, "brand" varchar(100), "serving_grams" real, "calories" real NOT NULL, "protein" real NOT NULL, "carbs" real NOT NULL, "fat" real NOT NULL, "fetched_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_analyses" ADD COLUMN "barcode" varchar(14)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "food_analyses" DROP COLUMN "barcode"`);
    await queryRunner.query(`DROP TABLE "products"`);
  }
}
