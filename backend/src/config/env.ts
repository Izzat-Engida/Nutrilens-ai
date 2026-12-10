import { z } from 'zod';
import { isValidTimeZone } from '../common/time-zone.js';

/**
 * Every environment variable the API reads. Checked once at startup, so a
 * missing or malformed value stops the app before it serves a request.
 */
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
  })
  .refine((env) => env.DB_TYPE !== 'postgres' || Boolean(env.DATABASE_URL), {
    path: ['DATABASE_URL'],
    message: 'is required when DB_TYPE=postgres',
  });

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
