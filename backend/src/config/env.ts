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

    // Signs access tokens (HS256). At least 32 bytes: `openssl rand -base64 32`.
    JWT_ACCESS_SECRET: z
      .string()
      .refine(
        (value) => Buffer.byteLength(value) >= 32,
        'must be at least 32 bytes (openssl rand -base64 32)',
      ),
    JWT_ACCESS_TTL: z.string().default('15m'),
    // One refresh token's life, and the most a sign-in can be extended by refreshing.
    JWT_REFRESH_TTL: z.string().default('30d'),
    JWT_REFRESH_ABSOLUTE_TTL: z.string().default('90d'),

    // Where meal photos are kept in development (local disk). Production: object storage (phase 8).
    UPLOAD_DIR: z.string().min(1).default('data/uploads'),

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

    // The page a password reset email links to (it gets ?token=…, asks for the new
    // password and posts both). Must be http(s): email clients don't open app schemes.
    // Production: an https App Link that opens the app.
    PASSWORD_RESET_URL: z
      .url({ protocol: /^https?$/, message: 'must be an http(s) URL' })
      .default('http://localhost:8081/reset-password'),
  })
  .refine((env) => env.DB_TYPE !== 'postgres' || Boolean(env.DATABASE_URL), {
    path: ['DATABASE_URL'],
    message: 'is required when DB_TYPE=postgres',
  })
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
