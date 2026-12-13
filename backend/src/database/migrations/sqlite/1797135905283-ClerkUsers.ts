import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Written by hand: links accounts to Clerk users. SQLite adds the column in
 * place; the generator would rebuild `users`, which is what cascade-deleted
 * the dev data once (see docs/backend-plan.md, decisions).
 */
export class ClerkUsers1797135905283 implements MigrationInterface {
  name = 'ClerkUsers1797135905283';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "clerk_user_id" varchar(64)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_clerk_user_id" ON "users" ("clerk_user_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_users_clerk_user_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "clerk_user_id"`);
  }
}
