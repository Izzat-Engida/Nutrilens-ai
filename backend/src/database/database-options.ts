import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { DataSourceOptions, LogLevel } from 'typeorm';
import type { Env } from '../config/env.js';
import { postgresMigrations } from './migrations/postgres/migrations.js';
import { sqliteMigrations } from './migrations/sqlite/migrations.js';
import { usePostgresUtc } from './postgres-utc.js';

export type DatabaseEnv = Pick<
  Env,
  'NODE_ENV' | 'DB_TYPE' | 'DATABASE_FILE' | 'DATABASE_URL'
>;

/**
 * One place that turns env into TypeORM options, shared by the Nest app and the
 * TypeORM CLI so both always talk to the same database.
 *
 * Migration SQL is specific to each database, so SQLite and PostgreSQL keep
 * their own migration lists. They are listed as classes rather than found by a
 * file glob, so the app, the CLI and the tests (which run the .ts sources) all
 * load the same ones. See docs/backend-plan.md, "SQLite now, Postgres later".
 */
export const databaseOptions = (env: DatabaseEnv): DataSourceOptions => {
  const common = {
    synchronize: false,
    migrationsRun: true,
    // Not 'error': expected failures (a duplicate email) are handled, and
    // unexpected ones are logged once by HttpExceptionFilter.
    logging: (env.NODE_ENV === 'development'
      ? ['warn', 'migration']
      : ['warn']) as LogLevel[],
  };

  if (env.DB_TYPE === 'postgres') {
    usePostgresUtc();
    return {
      ...common,
      type: 'postgres',
      url: env.DATABASE_URL,
      migrations: postgresMigrations,
      // e2e tests on Postgres start each app from an empty database. Only
      // under NODE_ENV=test, which only the test runner sets.
      dropSchema: env.NODE_ENV === 'test',
    };
  }

  if (env.DATABASE_FILE !== ':memory:') {
    mkdirSync(dirname(env.DATABASE_FILE), { recursive: true });
  }
  return {
    ...common,
    type: 'better-sqlite3',
    database: env.DATABASE_FILE,
    migrations: sqliteMigrations,
    // WAL lets reads continue while a write is in progress. Foreign keys are on
    // by default in TypeORM's SQLite driver, so ON DELETE CASCADE works.
    prepareDatabase: (db: { pragma: (sql: string) => unknown }) => {
      db.pragma('journal_mode = WAL');
    },
  };
};
