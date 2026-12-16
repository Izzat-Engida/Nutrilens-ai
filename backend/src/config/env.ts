import { z } from 'zod';
import { isValidTimeZone } from '../common/time-zone.js';

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),

    // SQLite in development, PostgreSQL in production. Same entities, different driver.
    DB_TYPE: z.enum(['sqlite', 'postgres']).default('sqlite'),
    DATABASE_FILE: z.string().min(1).default('data/nutrilens.db'),
    DATABASE_URL: z.string().optional(),

    // Comma-separated list of allowed browser origins (Expo web dev server by default).
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:8081')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),

    // Used to decide which calendar day a meal belongs to when the app doesn't say.
    DEFAULT_TIME_ZONE: z
      .string()
      .refine(isValidTimeZone, 'must be an IANA time zone')
      .default('Africa/Addis_Ababa'),

    // Clerk does sign-in (Google and email). The publishable key names the
    // Clerk instance, whose tokens we accept; the secret key reads a user's
    // email from Clerk's API on their first request (to link or create the
    // NutriLens account) and deletes the Clerk user with the account.
    CLERK_PUBLISHABLE_KEY: z
      .string()
      .refine(
        (value) => clerkIssuer(value) !== null,
        'must be a Clerk publishable key (pk_test_… or pk_live_…)',
      ),
    CLERK_SECRET_KEY: z.string().min(1),
    // Optional: the instance's PEM public key ("JWKS public key" on Clerk's API
    // keys page) to verify tokens without fetching keys. Tests use their own.
    CLERK_JWT_KEY: z.string().optional(),
    CLERK_API_URL: z.url().default('https://api.clerk.com/'),

    // Where scan photos are kept: `local` disk (development, tests, self-hosting
    // with a persistent volume) or `s3`, any S3-compatible bucket (production:
    // Neon object storage). The S3 settings are the standard AWS_* names, which
    // `neon deploy` writes into .env.
    PHOTO_STORAGE: z.enum(['local', 's3']).default('local'),
    UPLOAD_DIR: z.string().min(1).default('data/uploads'),
    S3_BUCKET: z.string().min(1).default('uploads'),
    // `https://endpoint/bucket/key` addresses. Neon (whose bucket host names
    // don't match its TLS certificate) and MinIO need it; `false` for AWS S3.
    S3_FORCE_PATH_STYLE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    AWS_ENDPOINT_URL_S3: z.url().optional(),
    AWS_REGION: z.string().min(1).optional(),
    AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
    AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),

    // What recognises meal photos and descriptions. `gemini` needs GEMINI_API_KEY;
    // `stand-in` guesses from the food table (tests, and running without a key).
    // Unset: gemini when a key is set, otherwise the stand-in.
    FOOD_RECOGNIZER: z.enum(['gemini', 'stand-in']).optional(),
    // From Google AI Studio (aistudio.google.com). The free tier is rate limited.
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().min(1).default('gemini-4-hydrogen'),
    // Barcode lookups. `open-food-facts` (free, no key) or `stand-in` (tests).
    PRODUCT_LOOKUP: z
      .enum(['open-food-facts', 'stand-in'])
      .default('open-food-facts'),
    OPEN_FOOD_FACTS_URL: z.url().default('https://world.openfoodfacts.org/'),
    // Open Food Facts asks every app to name itself: "AppName/Version (contact)".
    OPEN_FOOD_FACTS_USER_AGENT: z.string().min(1).default('NutriLens/0.1'),

    // What writes the Insights tips. `gemini` (same key as above) falls back to
    // `rules` whenever the model is busy. Unset: gemini when a key is set.
    TIPS_ENGINE: z.enum(['gemini', 'rules']).optional(),
  })
  .refine((env) => env.DB_TYPE !== 'postgres' || Boolean(env.DATABASE_URL), {
    path: ['DATABASE_URL'],
    message: 'is required when DB_TYPE=postgres',
  })
  .refine(
    (env) =>
      env.PHOTO_STORAGE !== 's3' ||
      Boolean(env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY),
    {
      path: ['AWS_ACCESS_KEY_ID'],
      message: 'and AWS_SECRET_ACCESS_KEY are required when PHOTO_STORAGE=s3',
    },
  )
  .refine(
    (env) => env.TIPS_ENGINE !== 'gemini' || Boolean(env.GEMINI_API_KEY),
    {
      path: ['GEMINI_API_KEY'],
      message: 'is required when TIPS_ENGINE=gemini',
    },
  )
  .refine(
    (env) => env.FOOD_RECOGNIZER !== 'gemini' || Boolean(env.GEMINI_API_KEY),
    {
      path: ['GEMINI_API_KEY'],
      message: 'is required when FOOD_RECOGNIZER=gemini',
    },
  );

/** The tips engine to use: the one asked for, or Gemini whenever a key is set. */
export const tipsEngineFor = (
  env: Pick<Env, 'TIPS_ENGINE' | 'GEMINI_API_KEY'>,
): 'gemini' | 'rules' =>
  env.TIPS_ENGINE ?? (env.GEMINI_API_KEY ? 'gemini' : 'rules');

/** The recogniser to use: the one asked for, or Gemini whenever a key is set. */
export const foodRecognizerFor = (
  env: Pick<Env, 'FOOD_RECOGNIZER' | 'GEMINI_API_KEY'>,
): 'gemini' | 'stand-in' =>
  env.FOOD_RECOGNIZER ?? (env.GEMINI_API_KEY ? 'gemini' : 'stand-in');

/**
 * The issuer of a Clerk instance's tokens, from its publishable key:
 * `pk_test_` + base64("<frontend api host>$") → `https://<host>`.
 */
export function clerkIssuer(publishableKey: string): string | null {
  const match = /^pk_(test|live)_([A-Za-z0-9+/=_-]+)$/.exec(publishableKey);
  if (!match) return null;
  const host = Buffer.from(match[2], 'base64').toString('utf8');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}\$$/i.test(host)) return null;
  return `https://${host.slice(0, -1)}`;
}

export type Env = z.infer<typeof envSchema>;

/** Validates `process.env`-like input; used by ConfigModule and by the TypeORM CLI data source. */
export const parseEnv = (raw: Record<string, unknown>): Env => {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  return result.data;
};
