import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { UsersService } from '../src/users/users.service.js';
import {
  clerkToken,
  createTestApp,
  type FakeClerkUsers,
  registerAndLogin,
} from './support/test-app.js';

// Sign-in is Clerk's; the API accepts Clerk session tokens and links each
// Clerk user to a NutriLens account by verified email.
describe('Clerk sign-in and account (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let clerk: FakeClerkUsers;
  let n = 0;
  /** A fresh, unused email and Clerk id per test. */
  const email = () => `user${++n}@example.com`;
  const clerkId = () => `user_auth${++n}`;
  const me = (token: string) =>
    request(http)
      .get('/api/accounts/account/')
      .set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    ({ app, http, clerk } = await createTestApp());
  });

  afterEach(() => {
    clerk.down = false;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('first request with a Clerk token', () => {
    it('creates the account from the Clerk user, then reuses it', async () => {
      const id = clerkId();
      const address = email();
      clerk.add({
        id,
        verifiedEmail: address.toUpperCase(),
        firstName: 'Selam',
        lastName: 'Tesfaye',
      });

      const first = await me(clerkToken(id)).expect(200);
      expect(first.body).toEqual({
        user: {
          id: expect.any(Number),
          email: address,
          first_name: 'Selam',
          last_name: 'Tesfaye',
        },
      });

      // Later requests don't need Clerk's API: the link is stored.
      clerk.down = true;
      const again = await me(clerkToken(id)).expect(200);
      expect(again.body.user.id).toBe(first.body.user.id);
    });

    it('links an existing account with the same email, keeping its data', async () => {
      const address = email();
      const existing = await app
        .get(UsersService)
        .create({ email: address, fullName: 'Old Account', timeZone: null });
      const id = clerkId();
      clerk.add({ id, verifiedEmail: address, firstName: 'New' });

      const res = await me(clerkToken(id)).expect(200);
      expect(res.body.user).toMatchObject({
        id: existing.id,
        first_name: 'Old',
        last_name: 'Account',
      });
    });

    it('refuses a Clerk user without a verified email, or one Clerk does not know', async () => {
      const unverified = clerkId();
      clerk.add({ id: unverified, verifiedEmail: null });
      await me(clerkToken(unverified)).expect(401);
      await me(clerkToken(clerkId())).expect(401);
    });

    it('answers 503 (not 401, which signs the app out) when Clerk is unreachable', async () => {
      const id = clerkId();
      clerk.add({ id, verifiedEmail: email() });
      clerk.down = true;
      const res = await me(clerkToken(id)).expect(503);
      expect(res.body).toEqual({
        detail: 'Sign-in is unavailable right now. Try again in a minute.',
      });
    });

    it('remembers the time zone the app reports', async () => {
      const { tokens, user } = await registerAndLogin(http, { email: email() });
      await me(tokens.access).set('X-Timezone', 'Europe/Berlin').expect(200);
      const saved = await app.get(UsersService).findById(user.id);
      expect(saved?.timeZone).toBe('Europe/Berlin');
    });
  });

  describe('tokens', () => {
    it('need a valid bearer token (401 as { detail })', async () => {
      const res = await request(http).get('/api/meals/').expect(401);
      expect(res.body).toEqual({ detail: expect.any(String) });
      await request(http)
        .get('/api/meals/')
        .set('Authorization', 'Bearer not-a-jwt')
        .expect(401);
    });

    it('refuses expired tokens, other issuers and other signing keys', async () => {
      const { clerkUserId } = await registerAndLogin(http, { email: email() });
      const now = Math.floor(Date.now() / 1000);
      const otherKey = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        publicKeyEncoding: { type: 'spki', format: 'pem' },
      }).privateKey;

      await me(clerkToken(clerkUserId)).expect(200);
      await me(
        clerkToken(clerkUserId, { iat: now - 600, exp: now - 300 }),
      ).expect(401);
      await me(
        clerkToken(clerkUserId, { iss: 'https://evil.clerk.accounts.dev' }),
      ).expect(401);
      await me(clerkToken(clerkUserId, {}, otherKey)).expect(401);
    });
  });

  describe('PUT/DELETE /api/accounts/account/', () => {
    it('updates the name and ignores an email (it is the Clerk sign-in email)', async () => {
      const address = email();
      const { tokens, user } = await registerAndLogin(http, {
        full_name: 'Old Name',
        email: address,
      });
      const res = await request(http)
        .put('/api/accounts/account/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .send({ full_name: 'New Full Name', email: email() })
        .expect(200);
      expect(res.body).toEqual({
        message: 'Account updated',
        user: { id: user.id, full_name: 'New Full Name', email: address },
      });
    });

    it('refuses a null or empty name', async () => {
      const { tokens } = await registerAndLogin(http, { email: email() });
      const auth = { Authorization: `Bearer ${tokens.access}` };
      for (const full_name of [null, '   ']) {
        const res = await request(http)
          .put('/api/accounts/account/')
          .set(auth)
          .send({ full_name })
          .expect(400);
        expect(res.body.full_name[0]).toMatch(/Enter your name/);
      }
    });

    it('deletes the account and its Clerk user; the token stops working', async () => {
      const { tokens, clerkUserId, user } = await registerAndLogin(http, {
        full_name: 'D E',
        email: email(),
      });
      await request(http)
        .delete('/api/accounts/account/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .expect(204);

      expect(clerk.removed).toContain(clerkUserId);
      expect(await app.get(UsersService).findById(user.id)).toBeNull();
      await me(tokens.access).expect(401);
    });

    it('keeps the account when Clerk cannot delete the user', async () => {
      const { tokens, user } = await registerAndLogin(http, { email: email() });
      clerk.down = true;
      await request(http)
        .delete('/api/accounts/account/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .expect(503);
      expect(await app.get(UsersService).findById(user.id)).not.toBeNull();
    });
  });

  it('no longer serves the old sign-in routes', async () => {
    for (const path of [
      'register',
      'login',
      'token/refresh',
      'logout',
      'password-reset',
    ]) {
      await request(http).post(`/api/accounts/${path}/`).send({}).expect(404);
    }
  });
});
