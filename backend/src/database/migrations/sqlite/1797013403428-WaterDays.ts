import type { MigrationInterface, QueryRunner } from 'typeorm';

export class WaterDays1797013403428 implements MigrationInterface {
  name = 'WaterDays1797013403428';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "water_days" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "date" varchar(10) NOT NULL, "total_ml" integer NOT NULL, "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_e6353b44a255f0c026a1e1c2fd9" UNIQUE ("user_id", "date"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "temporary_water_days" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "date" varchar(10) NOT NULL, "total_ml" integer NOT NULL, "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_e6353b44a255f0c026a1e1c2fd9" UNIQUE ("user_id", "date"), CONSTRAINT "FK_e30f9fed1f0b626098dadc87278" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_water_days"("id", "user_id", "date", "total_ml", "updated_at") SELECT "id", "user_id", "date", "total_ml", "updated_at" FROM "water_days"`,
    );
    await queryRunner.query(`DROP TABLE "water_days"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_water_days" RENAME TO "water_days"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "water_days" RENAME TO "temporary_water_days"`,
    );
    await queryRunner.query(
      `CREATE TABLE "water_days" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "date" varchar(10) NOT NULL, "total_ml" integer NOT NULL, "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_e6353b44a255f0c026a1e1c2fd9" UNIQUE ("user_id", "date"))`,
    );
    await queryRunner.query(
      `INSERT INTO "water_days"("id", "user_id", "date", "total_ml", "updated_at") SELECT "id", "user_id", "date", "total_ml", "updated_at" FROM "temporary_water_days"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_water_days"`);
    await queryRunner.query(`DROP TABLE "water_days"`);
  }
}
