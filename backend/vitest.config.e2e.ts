import { defineConfig } from 'vitest/config';
import { TEST_UPLOAD_DIR } from './test/support/paths.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['test/support/global-setup.ts'],
    // Each run gets a fresh in-memory SQLite database. These override .env.
    env: {
      NODE_ENV: 'test',
      DB_TYPE: 'sqlite',
      DATABASE_FILE: ':memory:',
      JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-0123',
      // Photos from tests go to a temporary folder, not the dev uploads.
      UPLOAD_DIR: TEST_UPLOAD_DIR,
      // Never call Gemini from tests, even when .env has a key.
      FOOD_RECOGNIZER: 'stand-in',
      TIPS_ENGINE: 'rules',
      PRODUCT_LOOKUP: 'stand-in',
    },
  },
});
