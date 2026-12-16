import { generateKeyPairSync } from 'node:crypto';
import { defineConfig } from 'vitest/config';
import { TEST_UPLOAD_DIR } from './test/support/paths.js';

// Tests sign their own Clerk-style session tokens with this pair; the API
// verifies them with the public half (CLERK_JWT_KEY), so no network.
const clerkKeys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

// Set TEST_DATABASE_URL (an empty, throwaway Postgres database: tests drop
// everything in it) to run on Postgres; otherwise in-memory SQLite.
const postgresUrl = process.env.TEST_DATABASE_URL;

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['test/support/global-setup.ts'],
    // One Postgres database is shared, so test files take turns on it.
    fileParallelism: !postgresUrl,
    // Each test app gets a fresh database: in-memory SQLite, or the Postgres
    // database emptied (dropSchema under NODE_ENV=test). These override .env.
    env: {
      NODE_ENV: 'test',
      ...(postgresUrl
        ? { DB_TYPE: 'postgres', DATABASE_URL: postgresUrl }
        : { DB_TYPE: 'sqlite', DATABASE_FILE: ':memory:' }),
      // Instance "clerk.nutrilens.test" (the issuer comes from this key).
      CLERK_PUBLISHABLE_KEY: `pk_test_${Buffer.from('clerk.nutrilens.test$').toString('base64')}`,
      CLERK_SECRET_KEY: 'sk_test_unused',
      CLERK_JWT_KEY: clerkKeys.publicKey,
      TEST_CLERK_PRIVATE_KEY: clerkKeys.privateKey,
      // Photos from tests go to a temporary folder, not the dev uploads.
      UPLOAD_DIR: TEST_UPLOAD_DIR,
      // Never call Gemini from tests, even when .env has a key.
      FOOD_RECOGNIZER: 'stand-in',
      TIPS_ENGINE: 'rules',
      PRODUCT_LOOKUP: 'stand-in',
    },
  },
});
