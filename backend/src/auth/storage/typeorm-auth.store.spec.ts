import type { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { DataSource } from 'typeorm';
import { sqliteMigrations } from '../../database/migrations/sqlite/migrations.js';
import { User } from '../../users/user.entity.js';
import {
  EmailTokenRow,
  RefreshTokenRow,
  RevokedTokenFamilyRow,
} from './auth-tables.entity.js';
import { TypeOrmAuthStore } from './typeorm-auth.store.js';

// The rules every store must follow, from @nestjs/authentication itself,
// run against our tables (created by the real migrations).
describe('TypeOrmAuthStore (store contract)', () => {
  const dataSource = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: [User, RefreshTokenRow, RevokedTokenFamilyRow, EmailTokenRow],
    migrations: sqliteMigrations,
  });
  const registry = { registerSource: () => undefined };

  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  const cases = authenticationStoreContract(
    async () => {
      // Fresh tables for each case.
      for (const entity of [
        RefreshTokenRow,
        RevokedTokenFamilyRow,
        EmailTokenRow,
      ]) {
        await dataSource.getRepository(entity).clear();
      }
      const store = new TypeOrmAuthStore(
        dataSource,
        registry as unknown as AuthenticationStorage,
      );
      store.maxPendingEmailTokens = 5;
      return { refreshTokens: store, emailTokens: store };
    },
    {
      contracts: ['refreshTokens', 'emailTokens'],
      concurrent: true,
      maxPending: 5,
    },
  );

  it.each(cases.map((c) => [c.name, c] as const))('%s', async (_name, c) => {
    await c.run();
  });
});
