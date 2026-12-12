import type { MigrationInterface, QueryRunner } from 'typeorm';

export class DailyTargets1797057969531 implements MigrationInterface {
  name = 'DailyTargets1797057969531';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "daily_targets" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "user_id" integer NOT NULL, "from_date" varchar(10) NOT NULL, "calories" integer NOT NULL, "protein" integer NOT NULL, "carbs" integer NOT NULL, "fat" integer NOT NULL, CONSTRAINT "UQ_0e8179043291046159ba3a6244b" UNIQUE ("user_id", "from_date"), CONSTRAINT "FK_7d6d9a988500352a06d3b1aea51" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "daily_targets"`);
  }
}
