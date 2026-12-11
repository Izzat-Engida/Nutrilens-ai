import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A scan becomes a list of foods (items) with a portion and nutrition each,
 * plus the user's description and why a scan failed. Confirmed scans keep
 * their food as one item; the stand-in's unconfirmed guesses are dropped,
 * and those scans become failed (they had no portions or nutrition).
 */
export class ScanItems1797008138691 implements MigrationInterface {
  name = 'ScanItems1797008138691';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "food_analysis_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "position" integer NOT NULL, "name" varchar(100) NOT NULL, "confidence" real, "grams" real NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL, "nutrition_source" varchar(16) NOT NULL, "alternatives" text NOT NULL DEFAULT ('[]'))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e85e87abe1d2ef9a52372934cf" ON "food_analysis_items" ("analysis_id") `,
    );
    await queryRunner.query(
      `INSERT INTO "food_analysis_items"("analysis_id", "position", "name", "confidence", "grams", "calories", "protein", "carbohydrates", "fat", "nutrition_source") SELECT "id", 0, "detected_food", "confidence", "estimated_portion_grams", "calories", "protein", "carbohydrates", "fat", 'food_table' FROM "food_analyses" WHERE "status" = 'confirmed' AND "detected_food" <> '' AND "estimated_portion_grams" IS NOT NULL AND "calories" IS NOT NULL`,
    );
    await queryRunner.query(`DROP INDEX "IDX_9ac40364c9d2979c39e095b8c9"`);
    await queryRunner.query(`DROP TABLE "food_predictions"`);
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_327ff135d52c0654490e566cf7e" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_food_analyses"("id", "user_id", "status", "image_path", "created_at") SELECT "id", "user_id", "status", "image_path", "created_at" FROM "food_analyses"`,
    );
    await queryRunner.query(`DROP TABLE "food_analyses"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_food_analyses" RENAME TO "food_analyses"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "failure_reason" varchar(16), "description" varchar(500), CONSTRAINT "FK_327ff135d52c0654490e566cf7e" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_food_analyses"("id", "user_id", "status", "image_path", "created_at") SELECT "id", "user_id", "status", "image_path", "created_at" FROM "food_analyses"`,
    );
    await queryRunner.query(`DROP TABLE "food_analyses"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_food_analyses" RENAME TO "food_analyses"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_e85e87abe1d2ef9a52372934cf"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_food_analysis_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "position" integer NOT NULL, "name" varchar(100) NOT NULL, "confidence" real, "grams" real NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL, "nutrition_source" varchar(16) NOT NULL, "alternatives" text NOT NULL DEFAULT ('[]'), CONSTRAINT "FK_e85e87abe1d2ef9a52372934cfb" FOREIGN KEY ("analysis_id") REFERENCES "food_analyses" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_food_analysis_items"("id", "analysis_id", "position", "name", "confidence", "grams", "calories", "protein", "carbohydrates", "fat", "nutrition_source", "alternatives") SELECT "id", "analysis_id", "position", "name", "confidence", "grams", "calories", "protein", "carbohydrates", "fat", "nutrition_source", "alternatives" FROM "food_analysis_items"`,
    );
    await queryRunner.query(`DROP TABLE "food_analysis_items"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_food_analysis_items" RENAME TO "food_analysis_items"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e85e87abe1d2ef9a52372934cf" ON "food_analysis_items" ("analysis_id") `,
    );
    await queryRunner.query(
      `UPDATE "food_analyses" SET "status" = 'failed', "failure_reason" = 'unrecognized' WHERE "status" = 'completed'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_e85e87abe1d2ef9a52372934cf"`);
    await queryRunner.query(
      `ALTER TABLE "food_analysis_items" RENAME TO "temporary_food_analysis_items"`,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analysis_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "position" integer NOT NULL, "name" varchar(100) NOT NULL, "confidence" real, "grams" real NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL, "nutrition_source" varchar(16) NOT NULL, "alternatives" text NOT NULL DEFAULT ('[]'))`,
    );
    await queryRunner.query(
      `INSERT INTO "food_analysis_items"("id", "analysis_id", "position", "name", "confidence", "grams", "calories", "protein", "carbohydrates", "fat", "nutrition_source", "alternatives") SELECT "id", "analysis_id", "position", "name", "confidence", "grams", "calories", "protein", "carbohydrates", "fat", "nutrition_source", "alternatives" FROM "temporary_food_analysis_items"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_food_analysis_items"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_e85e87abe1d2ef9a52372934cf" ON "food_analysis_items" ("analysis_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(
      `ALTER TABLE "food_analyses" RENAME TO "temporary_food_analyses"`,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_327ff135d52c0654490e566cf7e" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "food_analyses"("id", "user_id", "status", "image_path", "created_at") SELECT "id", "user_id", "status", "image_path", "created_at" FROM "temporary_food_analyses"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_food_analyses"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_6812ba5773cdfbf8e2b1a8118d"`);
    await queryRunner.query(
      `ALTER TABLE "food_analyses" RENAME TO "temporary_food_analyses"`,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analyses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "status" varchar(16) NOT NULL, "image_path" varchar(255), "detected_food" varchar(100) NOT NULL DEFAULT (''), "confidence" real, "estimated_portion_grams" real, "calories" real, "protein" real, "carbohydrates" real, "fat" real, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_327ff135d52c0654490e566cf7e" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "food_analyses"("id", "user_id", "status", "image_path", "created_at") SELECT "id", "user_id", "status", "image_path", "created_at" FROM "temporary_food_analyses"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_food_analyses"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `UPDATE "food_analyses" SET "detected_food" = COALESCE((SELECT "name" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0), ''), "estimated_portion_grams" = (SELECT "grams" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0), "confidence" = (SELECT "confidence" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0), "calories" = (SELECT "calories" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0), "protein" = (SELECT "protein" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0), "carbohydrates" = (SELECT "carbohydrates" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0), "fat" = (SELECT "fat" FROM "food_analysis_items" WHERE "analysis_id" = "food_analyses"."id" AND "position" = 0)`,
    );
    await queryRunner.query(
      `CREATE TABLE "food_predictions" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "analysis_id" integer NOT NULL, "label" varchar(100) NOT NULL, "confidence" real NOT NULL, "rank" integer NOT NULL, CONSTRAINT "FK_9ac40364c9d2979c39e095b8c91" FOREIGN KEY ("analysis_id") REFERENCES "food_analyses" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9ac40364c9d2979c39e095b8c9" ON "food_predictions" ("analysis_id") `,
    );
    await queryRunner.query(
      `INSERT INTO "food_predictions"("analysis_id", "label", "confidence", "rank") SELECT "analysis_id", "name", COALESCE("confidence", 1), "position" FROM "food_analysis_items"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_e85e87abe1d2ef9a52372934cf"`);
    await queryRunner.query(`DROP TABLE "food_analysis_items"`);
  }
}
