import type { MigrationInterface, QueryRunner } from 'typeorm';

export class MealsAndItems1796899404148 implements MigrationInterface {
  name = 'MealsAndItems1796899404148';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "meals" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "meal_type" varchar(16) NOT NULL, "consumed_at" datetime NOT NULL, "local_date" varchar(10) NOT NULL, "notes" varchar(500) NOT NULL DEFAULT (''), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f06b9e07f99d4d2aabc53ed73a" ON "meals" ("user_id", "local_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "meal_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "meal_id" integer NOT NULL, "food_name" varchar(100) NOT NULL, "quantity" real NOT NULL, "unit" varchar(20) NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_18e0df2ed0d1d1ade493a6b681" ON "meal_items" ("meal_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_f06b9e07f99d4d2aabc53ed73a"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_meals" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "meal_type" varchar(16) NOT NULL, "consumed_at" datetime NOT NULL, "local_date" varchar(10) NOT NULL, "notes" varchar(500) NOT NULL DEFAULT (''), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_d89009b328c39e42964f8b3f95b" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_meals"("id", "user_id", "meal_type", "consumed_at", "local_date", "notes", "created_at", "updated_at") SELECT "id", "user_id", "meal_type", "consumed_at", "local_date", "notes", "created_at", "updated_at" FROM "meals"`,
    );
    await queryRunner.query(`DROP TABLE "meals"`);
    await queryRunner.query(`ALTER TABLE "temporary_meals" RENAME TO "meals"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_f06b9e07f99d4d2aabc53ed73a" ON "meals" ("user_id", "local_date") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_18e0df2ed0d1d1ade493a6b681"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_meal_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "meal_id" integer NOT NULL, "food_name" varchar(100) NOT NULL, "quantity" real NOT NULL, "unit" varchar(20) NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL, CONSTRAINT "FK_18e0df2ed0d1d1ade493a6b6819" FOREIGN KEY ("meal_id") REFERENCES "meals" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_meal_items"("id", "meal_id", "food_name", "quantity", "unit", "calories", "protein", "carbohydrates", "fat") SELECT "id", "meal_id", "food_name", "quantity", "unit", "calories", "protein", "carbohydrates", "fat" FROM "meal_items"`,
    );
    await queryRunner.query(`DROP TABLE "meal_items"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_meal_items" RENAME TO "meal_items"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_18e0df2ed0d1d1ade493a6b681" ON "meal_items" ("meal_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_18e0df2ed0d1d1ade493a6b681"`);
    await queryRunner.query(
      `ALTER TABLE "meal_items" RENAME TO "temporary_meal_items"`,
    );
    await queryRunner.query(
      `CREATE TABLE "meal_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "meal_id" integer NOT NULL, "food_name" varchar(100) NOT NULL, "quantity" real NOT NULL, "unit" varchar(20) NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL)`,
    );
    await queryRunner.query(
      `INSERT INTO "meal_items"("id", "meal_id", "food_name", "quantity", "unit", "calories", "protein", "carbohydrates", "fat") SELECT "id", "meal_id", "food_name", "quantity", "unit", "calories", "protein", "carbohydrates", "fat" FROM "temporary_meal_items"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_meal_items"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_18e0df2ed0d1d1ade493a6b681" ON "meal_items" ("meal_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_f06b9e07f99d4d2aabc53ed73a"`);
    await queryRunner.query(`ALTER TABLE "meals" RENAME TO "temporary_meals"`);
    await queryRunner.query(
      `CREATE TABLE "meals" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "meal_type" varchar(16) NOT NULL, "consumed_at" datetime NOT NULL, "local_date" varchar(10) NOT NULL, "notes" varchar(500) NOT NULL DEFAULT (''), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `INSERT INTO "meals"("id", "user_id", "meal_type", "consumed_at", "local_date", "notes", "created_at", "updated_at") SELECT "id", "user_id", "meal_type", "consumed_at", "local_date", "notes", "created_at", "updated_at" FROM "temporary_meals"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_meals"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_f06b9e07f99d4d2aabc53ed73a" ON "meals" ("user_id", "local_date") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_18e0df2ed0d1d1ade493a6b681"`);
    await queryRunner.query(`DROP TABLE "meal_items"`);
    await queryRunner.query(`DROP INDEX "IDX_f06b9e07f99d4d2aabc53ed73a"`);
    await queryRunner.query(`DROP TABLE "meals"`);
  }
}
