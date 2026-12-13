/**
 * Data source for the TypeORM CLI (migration:generate / run / revert).
 * The CLI runs outside Nest, so entities are listed by glob instead of being
 * collected from forFeature(). Run it against the build: see package.json scripts.
 */
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { parseEnv } from '../config/env.js';
import { databaseOptions } from './database-options.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the real environment.
}

const env = parseEnv(process.env);

export default new DataSource({
  ...databaseOptions(env),
  entities: [join(import.meta.dirname, '..', '**', '*.entity.js')],
  migrationsRun: false,
});
