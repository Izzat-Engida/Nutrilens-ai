import { parseEnv } from './env.js';

describe('parseEnv', () => {
  it('fills in development defaults', () => {
    const env = parseEnv({});
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_TYPE: 'sqlite',
      DATABASE_FILE: 'data/nutrilens.db',
      CORS_ORIGINS: ['http://localhost:8081'],
      DEFAULT_TIME_ZONE: 'Africa/Addis_Ababa',
    });
  });

  it('splits CORS_ORIGINS and coerces PORT', () => {
    const env = parseEnv({
      PORT: '8080',
      CORS_ORIGINS: 'http://a.test, http://b.test ,',
    });
    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('requires DATABASE_URL for postgres', () => {
    expect(() => parseEnv({ DB_TYPE: 'postgres' })).toThrow(
      /DATABASE_URL: is required when DB_TYPE=postgres/,
    );
    expect(
      parseEnv({ DB_TYPE: 'postgres', DATABASE_URL: 'postgres://x' }).DB_TYPE,
    ).toBe('postgres');
  });

  it('rejects an unknown time zone', () => {
    expect(() => parseEnv({ DEFAULT_TIME_ZONE: 'Nowhere/Land' })).toThrow(
      /DEFAULT_TIME_ZONE/,
    );
  });
});
