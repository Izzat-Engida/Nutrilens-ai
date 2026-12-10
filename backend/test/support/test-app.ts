import { PasswordHasher } from '@nestjs/authentication';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { Mailer } from '../../src/mail/mailer.js';
import { Clock } from '../../src/time/clock.js';

/** Records emails instead of sending them, so tests can follow reset links. */
export class FakeMailer extends Mailer {
  readonly resets: { to: string; url: string }[] = [];

  sendPasswordReset({ to, url }: { to: string; url: string }) {
    this.resets.push({ to, url });
    return Promise.resolve();
  }

  /** The token from the newest reset link sent to `to`. */
  lastResetToken(to: string) {
    const link = this.resets.filter((mail) => mail.to === to).at(-1);
    return link ? new URL(link.url).searchParams.get('token') : null;
  }
}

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

/**
 * The real app on a fresh in-memory database, with a cheap password hash
 * (the default costs ~0.3 s per hash), a recording mailer and a settable clock.
 */
export const createTestApp = async (
  options: {
    override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
  } = {},
) => {
  const mailer = new FakeMailer();
  const clock = new FakeClock();
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    .overrideProvider(Mailer)
    .useValue(mailer);
  if (options.override) builder = options.override(builder);
  const moduleRef = await builder.compile();
  const app = configureApp(
    moduleRef.createNestApplication<NestExpressApplication>({ logger: false }),
  );
  await app.init();
  const http: App = app.getHttpServer();
  return { app, http, mailer, clock };
};

let lastIp = 0;
/**
 * A client address no other test used. The auth routes allow 10 requests a
 * minute per IP; the app trusts one proxy hop, so X-Forwarded-For sets it.
 */
export const freshClientIp = () => {
  lastIp += 1;
  return `10.0.${Math.floor(lastIp / 250)}.${(lastIp % 250) + 1}`;
};

export const registerAndLogin = async (
  http: App,
  user = {
    full_name: 'Selam Tesfaye',
    email: 'selam@example.com',
    password: 'password123',
  },
) => {
  const ip = freshClientIp();
  await request(http)
    .post('/api/accounts/register/')
    .set('X-Forwarded-For', ip)
    .send(user)
    .expect(201);
  const res = await request(http)
    .post('/api/accounts/login/')
    .set('X-Forwarded-For', ip)
    .send({ email: user.email, password: user.password })
    .expect(200);
  return res.body as {
    tokens: { access: string; refresh: string };
    user: { id: number; email: string };
  };
};
