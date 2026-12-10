import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DataSourceOptions, LogLevel } from 'typeorm';
import type { Env } from '../config/env.js';

/** Compiled migrations for the active database (`dist/database/migrations/<sqlite|postgres>`). */
const migrationsFor = (dbType: Env['DB_TYPE']) => [
  join(import.meta.dirname, 'migrations', dbType, '*.js'),
];

/**
 * One place that turns env into TypeORM options, shared by the Nest app and the
 * TypeORM CLI so both always talk to the same database.
 *
 * Migration SQL is specific to each database, so SQLite and PostgreSQL keep
 * their own migration folders. See docs/backend-plan.md, "SQLite now, Postgres later".
 */
export const databaseOptions = (env: Env): DataSourceOptions => {
  const common = {
    synchronize: false,
    migrations: migrationsFor(env.DB_TYPE),
    migrationsRun: true,
    logging: (env.NODE_ENV === 'development'
      ? ['error', 'warn', 'migration']
      : ['error']) as LogLevel[],
  };

  if (env.DB_TYPE === 'postgres') {
    return { ...common, type: 'postgres', url: env.DATABASE_URL };
  }

  if (env.DATABASE_FILE !== ':memory:') {
    mkdirSync(dirname(env.DATABASE_FILE), { recursive: true });
  }
  return {
    ...common,
    type: 'better-sqlite3',
    database: env.DATABASE_FILE,
    // WAL lets reads continue while a write is in progress.
    prepareDatabase: (db: { pragma: (sql: string) => unknown }) => {
      db.pragma('journal_mode = WAL');
    },
  };
};
