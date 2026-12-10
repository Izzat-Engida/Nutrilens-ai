import type { MigrationInterface } from 'typeorm';
import { UsersAndAuth1796898592362 } from './1796898592362-UsersAndAuth.js';

/**
 * SQLite migrations, oldest first. After `npm run migration:generate`, import
 * the new class here and append it.
 */
export const sqliteMigrations: (new () => MigrationInterface)[] = [
  UsersAndAuth1796898592362,
];
