import type { MigrationInterface } from 'typeorm';
import { Baseline1797403522651 } from './1797403522651-Baseline.js';
import { SeedFoods1797403522652 } from './1797403522652-SeedFoods.js';

/**
 * PostgreSQL migrations, oldest first. Generate new ones against a Postgres
 * database (DB_TYPE=postgres): `npm run migration:generate --
 * src/database/migrations/postgres/<Name>`, then import the class here and
 * append it. Every schema change needs a SQLite and a Postgres migration.
 */
export const postgresMigrations: (new () => MigrationInterface)[] = [
  Baseline1797403522651,
  SeedFoods1797403522652,
];
