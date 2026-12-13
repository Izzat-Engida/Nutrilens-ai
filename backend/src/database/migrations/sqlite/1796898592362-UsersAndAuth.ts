import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UsersAndAuth1796898592362 implements MigrationInterface {
  name = 'UsersAndAuth1796898592362';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "email" varchar(254) NOT NULL, "password_hash" varchar(255) NOT NULL, "first_name" varchar(100) NOT NULL DEFAULT (''), "last_name" varchar(100) NOT NULL DEFAULT (''), "time_zone" varchar(64), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_refresh_tokens" ("id" varchar(128) PRIMARY KEY NOT NULL, "family_id" varchar(128) NOT NULL, "user_id" varchar(128) NOT NULL, "created_at" datetime NOT NULL, "expires_at" datetime NOT NULL, "family_expires_at" datetime NOT NULL, "used_at" datetime, "claims" text)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f795ad14f31838e3ddc663ee15" ON "auth_refresh_tokens" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_044c20745eff448cbd0738cc4e" ON "auth_refresh_tokens" ("family_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_revoked_token_families" ("family_id" varchar(128) PRIMARY KEY NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_email_tokens" ("id" varchar(128) PRIMARY KEY NOT NULL, "purpose" varchar(32) NOT NULL, "user_id" varchar(128) NOT NULL, "email" varchar(254) NOT NULL, "fingerprint" varchar(128), "created_at" datetime NOT NULL, "expires_at" datetime NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_369a685ec655693b11cfa15aac" ON "auth_email_tokens" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_83802db20ccb86c32efa2a9607" ON "auth_email_tokens" ("user_id", "purpose") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_83802db20ccb86c32efa2a9607"`);
    await queryRunner.query(`DROP INDEX "IDX_369a685ec655693b11cfa15aac"`);
    await queryRunner.query(`DROP TABLE "auth_email_tokens"`);
    await queryRunner.query(`DROP TABLE "auth_revoked_token_families"`);
    await queryRunner.query(`DROP INDEX "IDX_044c20745eff448cbd0738cc4e"`);
    await queryRunner.query(`DROP INDEX "IDX_f795ad14f31838e3ddc663ee15"`);
    await queryRunner.query(`DROP TABLE "auth_refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
