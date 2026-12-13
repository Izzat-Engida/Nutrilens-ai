import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ProfileWaterGoal1797014382737 implements MigrationInterface {
  name = 'ProfileWaterGoal1797014382737';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "temporary_profiles" ("user_id" integer PRIMARY KEY NOT NULL, "goal" varchar(20) NOT NULL, "gender" varchar(10) NOT NULL, "age" integer NOT NULL, "height_cm" real NOT NULL, "weight_kg" real NOT NULL, "activity_level" varchar(20) NOT NULL, "target_weight_kg" real NOT NULL, "pace" varchar(10) NOT NULL, "unit_system" varchar(10) NOT NULL DEFAULT ('metric'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "water_goal_ml" integer, CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_profiles"("user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at") SELECT "user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at" FROM "profiles"`,
    );
    await queryRunner.query(`DROP TABLE "profiles"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_profiles" RENAME TO "profiles"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "profiles" RENAME TO "temporary_profiles"`,
    );
    await queryRunner.query(
      `CREATE TABLE "profiles" ("user_id" integer PRIMARY KEY NOT NULL, "goal" varchar(20) NOT NULL, "gender" varchar(10) NOT NULL, "age" integer NOT NULL, "height_cm" real NOT NULL, "weight_kg" real NOT NULL, "activity_level" varchar(20) NOT NULL, "target_weight_kg" real NOT NULL, "pace" varchar(10) NOT NULL, "unit_system" varchar(10) NOT NULL DEFAULT ('metric'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "profiles"("user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at") SELECT "user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at" FROM "temporary_profiles"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_profiles"`);
  }
}
