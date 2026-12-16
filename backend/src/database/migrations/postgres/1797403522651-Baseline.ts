import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * PostgreSQL baseline: the whole schema as of 2026-12-16, generated from the
 * entities against an empty database (the SQLite history before it is not
 * replayed). The old refresh/reset token tables and nothing else are left out.
 *
 * Timestamps are `timestamp without time zone` holding UTC: the database's
 * zone is set to UTC here (for now() and CURRENT_TIMESTAMP), and the app reads
 * and writes them as UTC (src/database/postgres-utc.ts).
 */

export class Baseline1797403522651 implements MigrationInterface {
  name = 'Baseline1797403522651';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`SET TIME ZONE 'UTC'`);
    await queryRunner.query(
      `DO $$ BEGIN EXECUTE format('ALTER DATABASE %I SET timezone TO %L', current_database(), 'UTC'); END $$`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "email" character varying(254) NOT NULL, "clerk_user_id" character varying(64), "password_hash" character varying(255) NOT NULL, "first_name" character varying(100) NOT NULL DEFAULT '', "last_name" character varying(100) NOT NULL DEFAULT '', "time_zone" character varying(64), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_clerk_user_id" ON "users"  ("clerk_user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analyses" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "status" character varying(16) NOT NULL, "failure_reason" character varying(16), "image_path" character varying(255), "barcode" character varying(14), "description" character varying(500), "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_44ab3908679b6a1673ce9f07a60" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6812ba5773cdfbf8e2b1a8118d" ON "food_analyses"  ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "food_analysis_items" ("id" SERIAL NOT NULL, "analysis_id" integer NOT NULL, "position" integer NOT NULL, "name" character varying(100) NOT NULL, "confidence" real, "grams" real NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL, "nutrition_source" character varying(16) NOT NULL, "alternatives" text NOT NULL DEFAULT '[]', CONSTRAINT "PK_6827700ea6b3b1afa996200f7ca" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e85e87abe1d2ef9a52372934cf" ON "food_analysis_items"  ("analysis_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "foods" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "aliases" text NOT NULL DEFAULT '[]', "serving_grams" real NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbs" real NOT NULL, "fat" real NOT NULL, "is_ethiopian" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_c3cf46642750fce8fea692ad946" UNIQUE ("name"), CONSTRAINT "PK_0cc83421325632f61fa27a52b59" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "meals" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "meal_type" character varying(16) NOT NULL, "consumed_at" TIMESTAMP NOT NULL, "local_date" character varying(10) NOT NULL, "notes" character varying(500) NOT NULL DEFAULT '', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e6f830ac9b463433b58ad6f1a59" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f06b9e07f99d4d2aabc53ed73a" ON "meals"  ("user_id", "local_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "meal_items" ("id" SERIAL NOT NULL, "meal_id" integer NOT NULL, "food_name" character varying(100) NOT NULL, "quantity" real NOT NULL, "unit" character varying(20) NOT NULL, "calories" real NOT NULL, "protein" real NOT NULL, "carbohydrates" real NOT NULL, "fat" real NOT NULL, CONSTRAINT "PK_1e2d1209132a6ae53837e349a60" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_18e0df2ed0d1d1ade493a6b681" ON "meal_items"  ("meal_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("barcode" character varying(14) NOT NULL, "name" character varying(100) NOT NULL, "brand" character varying(100), "serving_grams" real, "calories" real NOT NULL, "protein" real NOT NULL, "carbs" real NOT NULL, "fat" real NOT NULL, "fetched_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_adfc522baf9d9b19cd7d9461b7e" PRIMARY KEY ("barcode"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "profiles" ("user_id" integer NOT NULL, "goal" character varying(20) NOT NULL, "gender" character varying(10) NOT NULL, "age" integer NOT NULL, "height_cm" real NOT NULL, "weight_kg" real NOT NULL, "activity_level" character varying(20) NOT NULL, "target_weight_kg" real NOT NULL, "pace" character varying(10) NOT NULL, "unit_system" character varying(10) NOT NULL DEFAULT 'metric', "water_goal_ml" integer, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9e432b7df0d182f8d292902d1a2" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "daily_targets" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "from_date" character varying(10) NOT NULL, "calories" integer NOT NULL, "protein" integer NOT NULL, "carbs" integer NOT NULL, "fat" integer NOT NULL, CONSTRAINT "UQ_0e8179043291046159ba3a6244b" UNIQUE ("user_id", "from_date"), CONSTRAINT "PK_4eee95d93357b2530ede5d5f2d6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "recommendations" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "type" character varying(32) NOT NULL, "title" character varying(120) NOT NULL, "message" text NOT NULL, "priority" character varying(8) NOT NULL, "is_read" boolean NOT NULL DEFAULT false, "expires_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_23a8d2db26db8cabb6ae9d6cd87" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c28b04b74d16f24e0603b8568" ON "recommendations"  ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "water_days" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "date" character varying(10) NOT NULL, "total_ml" integer NOT NULL, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_e6353b44a255f0c026a1e1c2fd9" UNIQUE ("user_id", "date"), CONSTRAINT "PK_ef8f31ea30f9b4bc93046288d82" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "weight_entries" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "weight_kg" real NOT NULL, "date" character varying(10) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_d66e04025549481180823eb8209" UNIQUE ("user_id", "date"), CONSTRAINT "PK_31b8520819a1fde89cc47613dec" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_analyses" ADD CONSTRAINT "FK_327ff135d52c0654490e566cf7e" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_analysis_items" ADD CONSTRAINT "FK_e85e87abe1d2ef9a52372934cfb" FOREIGN KEY ("analysis_id") REFERENCES "food_analyses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "meals" ADD CONSTRAINT "FK_d89009b328c39e42964f8b3f95b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "meal_items" ADD CONSTRAINT "FK_18e0df2ed0d1d1ade493a6b6819" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "profiles" ADD CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "daily_targets" ADD CONSTRAINT "FK_7d6d9a988500352a06d3b1aea51" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "recommendations" ADD CONSTRAINT "FK_36a0fe63642889bc60ceebce002" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "water_days" ADD CONSTRAINT "FK_e30f9fed1f0b626098dadc87278" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "weight_entries" ADD CONSTRAINT "FK_565a2952209d6cf8da209f6c9c1" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "weight_entries" DROP CONSTRAINT "FK_565a2952209d6cf8da209f6c9c1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "water_days" DROP CONSTRAINT "FK_e30f9fed1f0b626098dadc87278"`,
    );
    await queryRunner.query(
      `ALTER TABLE "recommendations" DROP CONSTRAINT "FK_36a0fe63642889bc60ceebce002"`,
    );
    await queryRunner.query(
      `ALTER TABLE "daily_targets" DROP CONSTRAINT "FK_7d6d9a988500352a06d3b1aea51"`,
    );
    await queryRunner.query(
      `ALTER TABLE "profiles" DROP CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "meal_items" DROP CONSTRAINT "FK_18e0df2ed0d1d1ade493a6b6819"`,
    );
    await queryRunner.query(
      `ALTER TABLE "meals" DROP CONSTRAINT "FK_d89009b328c39e42964f8b3f95b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_analysis_items" DROP CONSTRAINT "FK_e85e87abe1d2ef9a52372934cfb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_analyses" DROP CONSTRAINT "FK_327ff135d52c0654490e566cf7e"`,
    );
    await queryRunner.query(`DROP TABLE "weight_entries"`);
    await queryRunner.query(`DROP TABLE "water_days"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3c28b04b74d16f24e0603b8568"`,
    );
    await queryRunner.query(`DROP TABLE "recommendations"`);
    await queryRunner.query(`DROP TABLE "daily_targets"`);
    await queryRunner.query(`DROP TABLE "profiles"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_18e0df2ed0d1d1ade493a6b681"`,
    );
    await queryRunner.query(`DROP TABLE "meal_items"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f06b9e07f99d4d2aabc53ed73a"`,
    );
    await queryRunner.query(`DROP TABLE "meals"`);
    await queryRunner.query(`DROP TABLE "foods"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e85e87abe1d2ef9a52372934cf"`,
    );
    await queryRunner.query(`DROP TABLE "food_analysis_items"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6812ba5773cdfbf8e2b1a8118d"`,
    );
    await queryRunner.query(`DROP TABLE "food_analyses"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_users_clerk_user_id"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(
      `DO $$ BEGIN EXECUTE format('ALTER DATABASE %I RESET timezone', current_database()); END $$`,
    );
  }
}
