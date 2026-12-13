import { createSign } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { ClerkUsers, type ClerkUserInfo } from '../../src/clerk/clerk-users.js';
import { clerkIssuer } from '../../src/config/env.js';
import { Clock } from '../../src/time/clock.js';

/** Clerk's user directory, in memory. Tests add the users Clerk would know. */
export class FakeClerkUsers extends ClerkUsers {
  readonly users = new Map<string, ClerkUserInfo>();
  readonly removed: string[] = [];
  /** Makes Clerk unreachable (lookups and deletes throw). */
  down = false;

  add(user: Partial<ClerkUserInfo> & { id: string }) {
    const info: ClerkUserInfo = {
      verifiedEmail: null,
      firstName: '',
      lastName: '',
      ...user,
    };
    this.users.set(info.id, info);
    return info;
  }

  find(id: string) {
    if (this.down) return Promise.reject(new Error('Clerk is down'));
    return Promise.resolve(this.users.get(id) ?? null);
  }

  remove(id: string) {
    if (this.down) return Promise.reject(new Error('Clerk is down'));
    this.users.delete(id);
    this.removed.push(id);
    return Promise.resolve();
  }
}

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString('base64url');

/**
 * A Clerk-style session token (RS256) for `sub`, signed with the test key
 * whose public half the API trusts (vitest.config.e2e.ts). `claims` overrides
 * any claim; `key` signs with another private key.
 */
export const clerkToken = (
  sub: string,
  claims: Record<string, unknown> = {},
  key = process.env.TEST_CLERK_PRIVATE_KEY!,
) => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({
      iss: clerkIssuer(process.env.CLERK_PUBLISHABLE_KEY!),
      sub,
      sid: `sess_${sub.slice(5)}`,
      iat: now,
      nbf: now - 5,
      exp: now + 60,
      ...claims,
    }),
  );
  const signature = createSign('RSA-SHA256')
    .update(`${header}.${payload}`)
    .sign(key);
  return `${header}.${payload}.${base64url(signature)}`;
};

/** A clock tests can set; real time until `set()` is called. */
export class FakeClock extends Clock {
  private fixed: Date | null = null;
  set(instant: Date | string) {
    this.fixed = new Date(instant);
  }
  now() {
    return this.fixed ? new Date(this.fixed) : new Date();
  }
}

/** One fake Clerk for the whole run, so helpers don't need the app. */
const clerk = new FakeClerkUsers();

/**
 * The real app on a fresh in-memory database, with a fake Clerk directory
 * (tokens are verified for real, with the test key) and a settable clock.
 */
export const createTestApp = async (
  options: {
    override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
  } = {},
) => {
  const clock = new FakeClock();
  clerk.down = false;
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(ClerkUsers)
    .useValue(clerk);
  if (options.override) builder = options.override(builder);
  const moduleRef = await builder.compile();
  const app = configureApp(
    moduleRef.createNestApplication<NestExpressApplication>({ logger: false }),
  );
  await app.init();
  const http: App = app.getHttpServer();
  return { app, http, clock, clerk };
};

let lastClerkUser = 0;

/**
 * Signs a new person up through (fake) Clerk with a verified email and makes
 * their first API call, which creates the NutriLens account. The name keeps
 * the old helper's shape (`full_name`, `email`; `password` is ignored).
 */
export const registerAndLogin = async (
  http: App,
  user: { full_name?: string; email: string; password?: string } = {
    full_name: 'Selam Tesfaye',
    email: 'selam@example.com',
  },
) => {
  lastClerkUser += 1;
  const [firstName = '', ...rest] = (user.full_name ?? '').trim().split(/\s+/);
  const id = `user_test${lastClerkUser}`;
  clerk.add({
    id,
    verifiedEmail: user.email,
    firstName,
    lastName: rest.join(' '),
  });
  const access = clerkToken(id);
  const res = await request(http)
    .get('/api/accounts/account/')
    .set('Authorization', `Bearer ${access}`)
    .expect(200);
  return {
    clerkUserId: id,
    tokens: { access },
    user: res.body.user as {
      id: number;
      email: string;
      first_name: string;
      last_name: string;
    },
  };
};
