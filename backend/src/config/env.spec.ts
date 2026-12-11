import { foodRecognizerFor, parseEnv } from './env.js';

const SECRET = 'x'.repeat(32);
const parse = (raw: Record<string, unknown>) =>
  parseEnv({ JWT_ACCESS_SECRET: SECRET, ...raw });

describe('parseEnv', () => {
  it('fills in development defaults', () => {
    expect(parse({})).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_TYPE: 'sqlite',
      DATABASE_FILE: 'data/nutrilens.db',
      CORS_ORIGINS: ['http://localhost:8081'],
      DEFAULT_TIME_ZONE: 'Africa/Addis_Ababa',
      JWT_ACCESS_TTL: '15m',
      JWT_REFRESH_TTL: '30d',
      PASSWORD_RESET_URL: 'http://localhost:8081/reset-password',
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

  it('accepts only an http(s) reset URL', () => {
    expect(() =>
      parse({ PASSWORD_RESET_URL: 'nutrilens://reset-password' }),
    ).toThrow(/PASSWORD_RESET_URL/);
    expect(
      parse({ PASSWORD_RESET_URL: 'https://nutrilens.app/reset-password' })
        .PASSWORD_RESET_URL,
    ).toBe('https://nutrilens.app/reset-password');
  });

  it('requires a JWT secret of at least 32 bytes', () => {
    expect(() => parseEnv({})).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => parse({ JWT_ACCESS_SECRET: 'short' })).toThrow(
      /at least 32 bytes/,
    );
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
