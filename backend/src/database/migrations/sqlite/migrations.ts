import type { MigrationInterface } from 'typeorm';
import { UsersAndAuth1796898592362 } from './1796898592362-UsersAndAuth.js';
import { ProfilesAndWeights1796899018121 } from './1796899018121-ProfilesAndWeights.js';
import { MealsAndItems1796899404148 } from './1796899404148-MealsAndItems.js';
import { FoodsScansTips1796900342216 } from './1796900342216-FoodsScansTips.js';
import { SeedFoods1796900343216 } from './1796900343216-SeedFoods.js';
import { ScanItems1797008138691 } from './1797008138691-ScanItems.js';
import { WaterDays1797013403428 } from './1797013403428-WaterDays.js';
import { ProfileWaterGoal1797014382737 } from './1797014382737-ProfileWaterGoal.js';
import { DailyTargets1797057969531 } from './1797057969531-DailyTargets.js';
import { BarcodeProducts1797058190353 } from './1797058190353-BarcodeProducts.js';
import { ClerkUsers1797135905283 } from './1797135905283-ClerkUsers.js';

/**
 * SQLite migrations, oldest first. After `npm run migration:generate`, import
 * the new class here and append it.
 */
export const sqliteMigrations: (new () => MigrationInterface)[] = [
  UsersAndAuth1796898592362,
  ProfilesAndWeights1796899018121,
  MealsAndItems1796899404148,
  FoodsScansTips1796900342216,
  SeedFoods1796900343216,
  ScanItems1797008138691,
  WaterDays1797013403428,
  ProfileWaterGoal1797014382737,
  DailyTargets1797057969531,
  BarcodeProducts1797058190353,
  ClerkUsers1797135905283,
];
