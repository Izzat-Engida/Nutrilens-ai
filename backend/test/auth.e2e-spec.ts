import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { UsersService } from '../src/users/users.service.js';
import {
  createTestApp,
  type FakeMailer,
  freshClientIp,
  registerAndLogin,
} from './support/test-app.js';

// Response shapes are the app's contract: app/src/store/auth/authApi.ts.
describe('Auth and account (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let mailer: FakeMailer;
  let n = 0;
  /** A fresh, unused email per test. */
  const email = () => `user${++n}@example.com`;

  let ip = '';

  beforeAll(async () => {
    ({ app, http, mailer } = await createTestApp());
  });

  // Each test is its own client, so the per-IP auth rate limit (tested below) doesn't trip.
  beforeEach(() => {
    ip = freshClientIp();
  });
  const post = (url: string) =>
    request(http).post(url).set('X-Forwarded-For', ip);

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/accounts/register/', () => {
    it('creates the account and splits the name', async () => {
      const res = await post('/api/accounts/register/')
        .set('X-Timezone', 'Africa/Addis_Ababa')
        .send({
          full_name: '  Selam Tesfaye Bekele ',
          email: ' New@Example.COM ',
          password: 'password123',
        })
        .expect(201);
      expect(res.body).toEqual({
        message: 'Account created',
        user: {
          id: expect.any(Number),
          email: 'new@example.com',
          first_name: 'Selam',
          last_name: 'Tesfaye Bekele',
        },
      });
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);

      const saved = await app.get(UsersService).findById(res.body.user.id);
      expect(saved?.timeZone).toBe('Africa/Addis_Ababa');
    });

    it('refuses a taken email, whatever its case, as a 400 on `email`', async () => {
      const address = email();
      const body = {
        full_name: 'A B',
        email: address,
        password: 'password123',
      };
      await post('/api/accounts/register/').send(body).expect(201);
      const res = await post('/api/accounts/register/')
        .send({ ...body, email: address.toUpperCase() })
        .expect(400);
      expect(res.body).toEqual({
        email: ['An account with this email already exists. Sign in instead.'],
      });
    });

    it('explains each invalid field, primary message first', async () => {
      const res = await post('/api/accounts/register/')
        .send({ full_name: '', email: null, password: 'short' })
        .expect(400);
      expect(res.body.full_name[0]).toBe(
        'Enter your name (up to 100 characters).',
      );
      expect(res.body.email[0]).toBe('Enter a valid email address.');
      expect(res.body.password[0]).toBe(
        'Use at least 8 characters for your password.',
      );
    });
  });

  describe('POST /api/accounts/login/', () => {
    it('returns tokens and the user', async () => {
      const address = email();
      await post('/api/accounts/register/')
        .send({
          full_name: 'Abebe Kebede',
          email: address,
          password: 'password123',
        })
        .expect(201);
      const res = await post('/api/accounts/login/')
        .send({ email: address.toUpperCase(), password: 'password123' })
        .expect(200);
      expect(res.body).toEqual({
        message: 'Login successful',
        tokens: { access: expect.any(String), refresh: expect.any(String) },
        user: {
          id: expect.any(Number),
          email: address,
          first_name: 'Abebe',
          last_name: 'Kebede',
        },
      });
    });

    it('answers a wrong password and an unknown email identically', async () => {
      const address = email();
      await post('/api/accounts/register/')
        .send({ full_name: 'A B', email: address, password: 'password123' })
        .expect(201);
      const wrong = await post('/api/accounts/login/')
        .send({ email: address, password: 'not-the-password' })
        .expect(401);
      const unknown = await post('/api/accounts/login/')
        .send({ email: 'nobody@example.com', password: 'not-the-password' })
        .expect(401);
      expect(wrong.body).toEqual({ detail: 'Invalid email or password.' });
      expect(unknown.body).toEqual(wrong.body);
    });
  });

  describe('protected routes', () => {
    it('need a valid bearer token (401 as { detail })', async () => {
      const none = await request(http)
        .put('/api/accounts/account/')
        .send({})
        .expect(401);
      expect(none.body).toEqual({ detail: expect.any(String) });
      await request(http)
        .put('/api/accounts/account/')
        .set('Authorization', 'Bearer not-a-token')
        .send({})
        .expect(401);
    });
  });

  describe('token refresh and logout', () => {
    it('rotates the refresh token; reusing an old one signs that sign-in out', async () => {
      const { tokens } = await registerAndLogin(http, {
        full_name: 'R T',
        email: email(),
        password: 'password123',
      });
      const first = await post('/api/accounts/token/refresh/')
        .send({ refresh: tokens.refresh })
        .expect(200);
      expect(first.body).toEqual({
        access: expect.any(String),
        refresh: expect.any(String),
      });

      // Someone replays the spent token: refused, and the whole family is revoked…
      await post('/api/accounts/token/refresh/')
        .send({ refresh: tokens.refresh })
        .expect(401);
      // …so the legitimate newer token stops working too.
      await post('/api/accounts/token/refresh/')
        .send({ refresh: first.body.refresh })
        .expect(401);
    });

    it('logout revokes the refresh token and answers 204 even for unknown tokens', async () => {
      const { tokens } = await registerAndLogin(http, {
        full_name: 'L O',
        email: email(),
        password: 'password123',
      });
      await post('/api/accounts/logout/')
        .send({ refresh: tokens.refresh })
        .expect(204);
      await post('/api/accounts/token/refresh/')
        .send({ refresh: tokens.refresh })
        .expect(401);
      await post('/api/accounts/logout/')
        .send({ refresh: 'unknown' })
        .expect(204);
    });
  });

  describe('PUT/DELETE /api/accounts/account/', () => {
    it('updates name and email', async () => {
      const { tokens, user } = await registerAndLogin(http, {
        full_name: 'Old Name',
        email: email(),
        password: 'password123',
      });
      const newEmail = email();
      const res = await request(http)
        .put('/api/accounts/account/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .send({ full_name: 'New Full Name', email: newEmail.toUpperCase() })
        .expect(200);
      expect(res.body).toEqual({
        message: 'Account updated',
        user: { id: user.id, full_name: 'New Full Name', email: newEmail },
      });
    });

    it('refuses null fields and taken emails', async () => {
      const taken = email();
      await post('/api/accounts/register/')
        .send({ full_name: 'A B', email: taken, password: 'password123' })
        .expect(201);
      const { tokens } = await registerAndLogin(http, {
        full_name: 'C D',
        email: email(),
        password: 'password123',
      });
      const auth = { Authorization: `Bearer ${tokens.access}` };

      const nulls = await request(http)
        .put('/api/accounts/account/')
        .set(auth)
        .send({ email: null })
        .expect(400);
      expect(nulls.body.email[0]).toBe('Enter a valid email address.');
      const dup = await request(http)
        .put('/api/accounts/account/')
        .set(auth)
        .send({ email: taken })
        .expect(400);
      expect(dup.body).toEqual({
        email: ['An account with this email already exists. Sign in instead.'],
      });
    });

    it('deletes the account: its tokens stop working and the email is free again', async () => {
      const address = email();
      const { tokens } = await registerAndLogin(http, {
        full_name: 'D E',
        email: address,
        password: 'password123',
      });
      const auth = { Authorization: `Bearer ${tokens.access}` };
      await request(http)
        .delete('/api/accounts/account/')
        .set(auth)
        .expect(204);

      await request(http)
        .put('/api/accounts/account/')
        .set(auth)
        .send({})
        .expect(401);
      await post('/api/accounts/token/refresh/')
        .send({ refresh: tokens.refresh })
        .expect(401);
      await post('/api/accounts/register/')
        .send({ full_name: 'D E', email: address, password: 'password123' })
        .expect(201);
    });
  });

  describe('password reset', () => {
    it('answers the same for known and unknown emails, and only mails real accounts', async () => {
      const address = email();
      await post('/api/accounts/register/')
        .send({ full_name: 'P R', email: address, password: 'password123' })
        .expect(201);
      const known = await post('/api/accounts/password-reset/')
        .send({ email: address })
        .expect(200);
      const unknown = await post('/api/accounts/password-reset/')
        .send({ email: 'nobody@example.com' })
        .expect(200);
      expect(unknown.body).toEqual(known.body);

      await vi.waitFor(() =>
        expect(mailer.lastResetToken(address)).toBeTruthy(),
      );
      expect(
        mailer.resets.some((mail) => mail.to === 'nobody@example.com'),
      ).toBe(false);
    });

    it('sets the new password once, and signs every device out', async () => {
      const address = email();
      const { tokens } = await registerAndLogin(http, {
        full_name: 'P S',
        email: address,
        password: 'password123',
      });
      await post('/api/accounts/password-reset/')
        .send({ email: address })
        .expect(200);
      await vi.waitFor(() =>
        expect(mailer.lastResetToken(address)).toBeTruthy(),
      );
      const token = mailer.lastResetToken(address);

      const mismatch = await post('/api/accounts/password-reset/confirm/')
        .send({
          token,
          password: 'newpassword1',
          password_confirmation: 'different1',
        })
        .expect(400);
      expect(mismatch.body).toEqual({
        password_confirmation: ["The two passwords don't match."],
      });

      const ok = await post('/api/accounts/password-reset/confirm/')
        .send({
          token,
          password: 'newpassword1',
          password_confirmation: 'newpassword1',
        })
        .expect(200);
      expect(ok.body.message).toMatch(/Password updated/);

      // The link works once.
      const again = await post('/api/accounts/password-reset/confirm/')
        .send({
          token,
          password: 'newpassword2',
          password_confirmation: 'newpassword2',
        })
        .expect(400);
      expect(again.body).toEqual({
        token: [
          'This reset link is invalid or has expired. Ask for a new one.',
        ],
      });

      // Old password and old sign-ins are gone; the new password works.
      await post('/api/accounts/token/refresh/')
        .send({ refresh: tokens.refresh })
        .expect(401);
      await post('/api/accounts/login/')
        .send({ email: address, password: 'password123' })
        .expect(401);
      await post('/api/accounts/login/')
        .send({ email: address, password: 'newpassword1' })
        .expect(200);
    });
  });
});

describe('Auth rate limit (e2e)', () => {
  it('allows 10 requests a minute per route and IP, then answers 429 { detail }', async () => {
    const { app, http } = await createTestApp();
    try {
      for (let i = 0; i < 10; i++) {
        await request(http)
          .post('/api/accounts/password-reset/')
          .send({ email: 'x@example.com' })
          .expect(200);
      }
      const res = await request(http)
        .post('/api/accounts/password-reset/')
        .send({ email: 'x@example.com' })
        .expect(429);
      expect(res.body).toEqual({
        detail: 'Too many attempts. Wait a minute and try again.',
      });
      expect(res.headers['retry-after']).toBeDefined();
    } finally {
      await app.close();
    }
  });
});
