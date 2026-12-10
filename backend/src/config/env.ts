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
