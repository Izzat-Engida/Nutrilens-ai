import { clerkIssuer, foodRecognizerFor, parseEnv } from './env.js';

const CLERK = {
  CLERK_PUBLISHABLE_KEY:
    'pk_test_YWN0aXZlLWRhc3NpZS03MTMxLmNsZXJrLmFjY291bnRzLmRldiQ',
  CLERK_SECRET_KEY: 'sk_test_x',
};
const parse = (raw: Record<string, unknown>) => parseEnv({ ...CLERK, ...raw });

describe('parseEnv', () => {
  it('fills in development defaults', () => {
    expect(parse({})).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_TYPE: 'sqlite',
      DATABASE_FILE: 'data/nutrilens.db',
      CORS_ORIGINS: ['http://localhost:8081'],
      DEFAULT_TIME_ZONE: 'Africa/Addis_Ababa',
    });
  });

  it('splits CORS_ORIGINS and coerces PORT', () => {
    const env = parse({
      PORT: '8080',
      CORS_ORIGINS: 'http://a.test, http://b.test ,',
    });
    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('requires DATABASE_URL for postgres', () => {
    expect(() => parse({ DB_TYPE: 'postgres' })).toThrow(
      /DATABASE_URL: is required when DB_TYPE=postgres/,
    );
    expect(
      parse({ DB_TYPE: 'postgres', DATABASE_URL: 'postgres://x' }).DB_TYPE,
    ).toBe('postgres');
  });

  it('rejects an unknown time zone', () => {
    expect(() => parse({ DEFAULT_TIME_ZONE: 'Nowhere/Land' })).toThrow(
      /DEFAULT_TIME_ZONE/,
    );
  });

  it('needs the Clerk keys, and reads the issuer from the publishable key', () => {
    expect(() => parseEnv({})).toThrow(/CLERK_PUBLISHABLE_KEY/);
    expect(() => parseEnv({ ...CLERK, CLERK_SECRET_KEY: '' })).toThrow(
      /CLERK_SECRET_KEY/,
    );
    expect(() => parse({ CLERK_PUBLISHABLE_KEY: 'pk_test_bm9wZQ' })).toThrow(
      /Clerk publishable key/,
    );
    expect(clerkIssuer(CLERK.CLERK_PUBLISHABLE_KEY)).toBe(
      'https://active-dassie-7131.clerk.accounts.dev',
    );
    expect(clerkIssuer('sk_test_abc')).toBeNull();
  });

  it('uses Gemini when a key is set, unless told otherwise', () => {
    const recognizer = (raw: Record<string, unknown>) =>
      foodRecognizerFor(parse(raw));
    expect(recognizer({})).toBe('stand-in');
    expect(recognizer({ GEMINI_API_KEY: 'key' })).toBe('gemini');
    expect(
      recognizer({ GEMINI_API_KEY: 'key', FOOD_RECOGNIZER: 'stand-in' }),
    ).toBe('stand-in');
    expect(() => parse({ FOOD_RECOGNIZER: 'gemini' })).toThrow(
      /GEMINI_API_KEY: is required when FOOD_RECOGNIZER=gemini/,
    );
    expect(parse({}).GEMINI_MODEL).toBe('gemini-4-hydrogen');
  });
});
