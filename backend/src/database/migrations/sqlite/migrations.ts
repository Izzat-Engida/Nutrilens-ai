import type { MigrationInterface } from 'typeorm';
import { UsersAndAuth1796898592362 } from './1796898592362-UsersAndAuth.js';
import { ProfilesAndWeights1796899018121 } from './1796899018121-ProfilesAndWeights.js';

/**
 * SQLite migrations, oldest first. After `npm run migration:generate`, import
 * the new class here and append it.
 */
export const sqliteMigrations: (new () => MigrationInterface)[] = [
  UsersAndAuth1796898592362,
  ProfilesAndWeights1796899018121,
];
