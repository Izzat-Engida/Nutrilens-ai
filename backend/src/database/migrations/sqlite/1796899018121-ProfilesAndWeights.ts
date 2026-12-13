import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ProfilesAndWeights1796899018121 implements MigrationInterface {
  name = 'ProfilesAndWeights1796899018121';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "profiles" ("user_id" integer PRIMARY KEY NOT NULL, "goal" varchar(20) NOT NULL, "gender" varchar(10) NOT NULL, "age" integer NOT NULL, "height_cm" real NOT NULL, "weight_kg" real NOT NULL, "activity_level" varchar(20) NOT NULL, "target_weight_kg" real NOT NULL, "pace" varchar(10) NOT NULL, "unit_system" varchar(10) NOT NULL DEFAULT ('metric'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `CREATE TABLE "weight_entries" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "weight_kg" real NOT NULL, "date" varchar(10) NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_d66e04025549481180823eb8209" UNIQUE ("user_id", "date"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "temporary_profiles" ("user_id" integer PRIMARY KEY NOT NULL, "goal" varchar(20) NOT NULL, "gender" varchar(10) NOT NULL, "age" integer NOT NULL, "height_cm" real NOT NULL, "weight_kg" real NOT NULL, "activity_level" varchar(20) NOT NULL, "target_weight_kg" real NOT NULL, "pace" varchar(10) NOT NULL, "unit_system" varchar(10) NOT NULL DEFAULT ('metric'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_profiles"("user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at") SELECT "user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at" FROM "profiles"`,
    );
    await queryRunner.query(`DROP TABLE "profiles"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_profiles" RENAME TO "profiles"`,
    );
    await queryRunner.query(
      `CREATE TABLE "temporary_weight_entries" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "weight_kg" real NOT NULL, "date" varchar(10) NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_d66e04025549481180823eb8209" UNIQUE ("user_id", "date"), CONSTRAINT "FK_565a2952209d6cf8da209f6c9c1" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_weight_entries"("id", "user_id", "weight_kg", "date", "created_at") SELECT "id", "user_id", "weight_kg", "date", "created_at" FROM "weight_entries"`,
    );
    await queryRunner.query(`DROP TABLE "weight_entries"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_weight_entries" RENAME TO "weight_entries"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "weight_entries" RENAME TO "temporary_weight_entries"`,
    );
    await queryRunner.query(
      `CREATE TABLE "weight_entries" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "weight_kg" real NOT NULL, "date" varchar(10) NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_d66e04025549481180823eb8209" UNIQUE ("user_id", "date"))`,
    );
    await queryRunner.query(
      `INSERT INTO "weight_entries"("id", "user_id", "weight_kg", "date", "created_at") SELECT "id", "user_id", "weight_kg", "date", "created_at" FROM "temporary_weight_entries"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_weight_entries"`);
    await queryRunner.query(
      `ALTER TABLE "profiles" RENAME TO "temporary_profiles"`,
    );
    await queryRunner.query(
      `CREATE TABLE "profiles" ("user_id" integer PRIMARY KEY NOT NULL, "goal" varchar(20) NOT NULL, "gender" varchar(10) NOT NULL, "age" integer NOT NULL, "height_cm" real NOT NULL, "weight_kg" real NOT NULL, "activity_level" varchar(20) NOT NULL, "target_weight_kg" real NOT NULL, "pace" varchar(10) NOT NULL, "unit_system" varchar(10) NOT NULL DEFAULT ('metric'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `INSERT INTO "profiles"("user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at") SELECT "user_id", "goal", "gender", "age", "height_cm", "weight_kg", "activity_level", "target_weight_kg", "pace", "unit_system", "created_at", "updated_at" FROM "temporary_profiles"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_profiles"`);
    await queryRunner.query(`DROP TABLE "weight_entries"`);
    await queryRunner.query(`DROP TABLE "profiles"`);
  }
}
