import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // Each run gets a fresh in-memory SQLite database; real env and .env are not used.
    env: {
      NODE_ENV: 'test',
      DB_TYPE: 'sqlite',
      DATABASE_FILE: ':memory:',
      JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-0123',
    },
  },
});
