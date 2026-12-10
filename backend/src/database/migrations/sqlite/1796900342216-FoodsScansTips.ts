import type { MigrationInterface, QueryRunner } from 'typeorm';

export class FoodsScansTips1796900342216 implements MigrationInterface {
  name = 'FoodsScansTips1796900342216';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "food_predictions" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "label" varchar(100) NOT NULL, "confidence" real NOT NULL, "rank" integer NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9ac40364c9d2979c39e095b8c9" ON "food_predictions" ("analysis_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "detected_food" varchar(100) NOT NULL DEFAULT (''), "confidence" real, "estimated_portion_grams" real, "calories" real, "protein" real, "carbohydrates" real, "fat" real, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "foods" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "name" varchar(100) NOT NULL, "aliases" text NOT NULL DEFAULT ('[]'), "serving_grams" real NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbs" real NOT NULL, "fat" real NOT NULL, "is_ethiopian" boolean NOT NULL DEFAULT (0), CONSTRAINT "UQ_c3cf46642750fce8fea692ad946" UNIQUE ("name"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "recommendations" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "type" varchar(32) NOT NULL, "title" varchar(120) NOT NULL, "message" text NOT NULL, "priority" varchar(8) NOT NULL, "is_read" boolean NOT NULL DEFAULT (0), "expires_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c28b04b74d16f24e0603b8568" ON "recommendations" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_9ac40364c9d2979c39e095b8c9"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_food_predictions" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "label" varchar(100) NOT NULL, "confidence" real NOT NULL, "rank" integer NOT NULL, CONSTRAINT "FK_9ac40364c9d2979c39e095b8c91" FOREIGN KEY ("analysis_id") REFERENCES "food_analyses" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_food_predictions"("id", "analysis_id", "label", "confidence", "rank") SELECT "id", "analysis_id", "label", "confidence", "rank" FROM "food_predictions"`,
    );
    await queryRunner.query(`DROP TABLE "food_predictions"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_food_predictions" RENAME TO "food_predictions"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9ac40364c9d2979c39e095b8c9" ON "food_predictions" ("analysis_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "detected_food" varchar(100) NOT NULL DEFAULT (''), "confidence" real, "estimated_portion_grams" real, "calories" real, "protein" real, "carbohydrates" real, "fat" real, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_327ff135d52c0654490e566cf7e" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_food_analyses"("id", "user_id", "status", "image_path", "detected_food", "confidence", "estimated_portion_grams", "calories", "protein", "carbohydrates", "fat", "created_at") SELECT "id", "user_id", "status", "image_path", "detected_food", "confidence", "estimated_portion_grams", "calories", "protein", "carbohydrates", "fat", "created_at" FROM "food_analyses"`,
    );
    await queryRunner.query(`DROP TABLE "food_analyses"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_food_analyses" RENAME TO "food_analyses"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_3c28b04b74d16f24e0603b8568"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_recommendations" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "type" varchar(32) NOT NULL, "title" varchar(120) NOT NULL, "message" text NOT NULL, "priority" varchar(8) NOT NULL, "is_read" boolean NOT NULL DEFAULT (0), "expires_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_36a0fe63642889bc60ceebce002" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_recommendations"("id", "user_id", "type", "title", "message", "priority", "is_read", "expires_at", "created_at") SELECT "id", "user_id", "type", "title", "message", "priority", "is_read", "expires_at", "created_at" FROM "recommendations"`,
    );
    await queryRunner.query(`DROP TABLE "recommendations"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_recommendations" RENAME TO "recommendations"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c28b04b74d16f24e0603b8568" ON "recommendations" ("user_id", "created_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_3c28b04b74d16f24e0603b8568"`);
    await queryRunner.query(
      `ALTER TABLE "recommendations" RENAME TO "temporary_recommendations"`,
    );
    await queryRunner.query(
      `CREATE TABLE "recommendations" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "type" varchar(32) NOT NULL, "title" varchar(120) NOT NULL, "message" text NOT NULL, "priority" varchar(8) NOT NULL, "is_read" boolean NOT NULL DEFAULT (0), "expires_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `INSERT INTO "recommendations"("id", "user_id", "type", "title", "message", "priority", "is_read", "expires_at", "created_at") SELECT "id", "user_id", "type", "title", "message", "priority", "is_read", "expires_at", "created_at" FROM "temporary_recommendations"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_recommendations"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_3c28b04b74d16f24e0603b8568" ON "recommendations" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(
      `ALTER TABLE "food_analyses" RENAME TO "temporary_food_analyses"`,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "detected_food" varchar(100) NOT NULL DEFAULT (''), "confidence" real, "estimated_portion_grams" real, "calories" real, "protein" real, "carbohydrates" real, "fat" real, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `INSERT INTO "food_analyses"("id", "user_id", "status", "image_path", "detected_food", "confidence", "estimated_portion_grams", "calories", "protein", "carbohydrates", "fat", "created_at") SELECT "id", "user_id", "status", "image_path", "detected_food", "confidence", "estimated_portion_grams", "calories", "protein", "carbohydrates", "fat", "created_at" FROM "temporary_food_analyses"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_food_analyses"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_9ac40364c9d2979c39e095b8c9"`);
    await queryRunner.query(
      `ALTER TABLE "food_predictions" RENAME TO "temporary_food_predictions"`,
    );
    await queryRunner.query(
      `CREATE TABLE "food_predictions" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "label" varchar(100) NOT NULL, "confidence" real NOT NULL, "rank" integer NOT NULL)`,
    );
    await queryRunner.query(
      `INSERT INTO "food_predictions"("id", "analysis_id", "label", "confidence", "rank") SELECT "id", "analysis_id", "label", "confidence", "rank" FROM "temporary_food_predictions"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_food_predictions"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_9ac40364c9d2979c39e095b8c9" ON "food_predictions" ("analysis_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_3c28b04b74d16f24e0603b8568"`);
    await queryRunner.query(`DROP TABLE "recommendations"`);
    await queryRunner.query(`DROP TABLE "foods"`);
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(`DROP TABLE "food_analyses"`);
    await queryRunner.query(`DROP INDEX "IDX_9ac40364c9d2979c39e095b8c9"`);
    await queryRunner.query(`DROP TABLE "food_predictions"`);
  }
}
