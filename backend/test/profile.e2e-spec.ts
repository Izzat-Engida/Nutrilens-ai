import type { NestExpressApplication } from '@nestjs/platform-express';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { Profile } from '../src/profile/profile.entity.js';
import { WeightEntry } from '../src/tracking/weight-entry.entity.js';
import {
  createTestApp,
  type FakeClock,
  registerAndLogin,
} from './support/test-app.js';

// Shapes are the app's contract: app/src/store/onboarding/profileApi.ts.
const onboarding = {
  goal: 'lose_weight',
  gender: 'Female',
  age: 29,
  height_cm: 163,
  weight_kg: 68.4,
  activity_level: 'lightly_active',
  target_weight_kg: 62,
  pace: 'Steady',
  unit_system: 'metric',
};
// What the API returns: the answers, plus settings with defaults (water goal: automatic).
const saved = { ...onboarding, water_goal_ml: null };

describe('Profile (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let clock: FakeClock;
  let n = 0;

  /** A new signed-in user; returns request helpers that send their token. */
  const newUser = async () => {
    const { tokens, user } = await registerAndLogin(http, {
      full_name: 'Selam Tesfaye',
      email: `profile${++n}@example.com`,
      password: 'password123',
    });
    const auth = (r: request.Test) =>
      r.set('Authorization', `Bearer ${tokens.access}`);
    return {
      id: user.id,
      access: tokens.access,
      get: () => auth(request(http).get('/api/accounts/profile/')),
      post: (body: object) =>
        auth(request(http).post('/api/accounts/profile/')).send(body),
      put: (body: object) =>
        auth(request(http).put('/api/accounts/profile/')).send(body),
    };
  };

  const weighIns = (userId: number) =>
    app
      .get<DataSource>(getDataSourceToken())
      .getRepository(WeightEntry)
      .find({ where: { userId }, order: { date: 'ASC' } });

  beforeAll(async () => {
    ({ app, http, clock } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('needs a signed-in user', async () => {
    await request(http).get('/api/accounts/profile/').expect(401);
  });

  it('is 404 before onboarding (the app then shows onboarding)', async () => {
    const user = await newUser();
    const res = await user.get().expect(404);
    expect(res.body).toEqual({ detail: 'Profile not found.' });
  });

  it('saves the onboarding answers and returns them', async () => {
    const user = await newUser();
    const created = await user.post(onboarding).expect(201);
    expect(created.body).toEqual({
      message: 'Profile saved',
      profile: saved,
    });
    const fetched = await user.get().expect(200);
    expect(fetched.body).toEqual(saved);
  });

  it('records the weight as a weigh-in on the user’s local day', async () => {
    // 21:30 UTC on the 9th is already 00:30 on the 10th in Addis Ababa.
    clock.set('2026-12-09T21:30:00Z');
    const addis = await newUser();
    await addis
      .post(onboarding)
      .set('X-Timezone', 'Africa/Addis_Ababa')
      .expect(201);
    expect(await weighIns(addis.id)).toMatchObject([
      { date: '2026-12-10', weightKg: 68.4 },
    ]);

    const newYork = await newUser();
    await newYork
      .post(onboarding)
      .set('X-Timezone', 'America/New_York')
      .expect(201);
    expect(await weighIns(newYork.id)).toMatchObject([{ date: '2026-12-09' }]);
  });

  it('explains invalid answers, field by field', async () => {
    const user = await newUser();
    const res = await user
      .post({
        ...onboarding,
        gender: 'X',
        age: null,
        height_cm: 50,
        pace: undefined,
      })
      .expect(400);
    expect(res.body).toEqual({
      gender: ['Choose your sex.'],
      age: expect.arrayContaining(['Enter your age in whole years.']),
      height_cm: ['Enter a height between 100 and 250 cm.'],
      pace: ['Choose a pace.'],
    });
    await user.get().expect(404);
  });

  describe('PUT', () => {
    it('is 404 without a profile', async () => {
      const user = await newUser();
      await user.put({ goal: 'gain_weight' }).expect(404);
    });

    it('changes only the fields sent', async () => {
      const user = await newUser();
      await user.post(onboarding).expect(201);
      const res = await user
        .put({ goal: 'maintain_weight', unit_system: 'imperial' })
        .expect(200);
      expect(res.body).toEqual({
        message: 'Profile saved',
        profile: {
          ...saved,
          goal: 'maintain_weight',
          unit_system: 'imperial',
        },
      });
      expect(await weighIns(user.id)).toHaveLength(1);
    });

    it('turns a new weight into today’s weigh-in, replacing one from earlier today', async () => {
      clock.set('2026-12-10T08:00:00Z');
      const user = await newUser();
      await user.post(onboarding).expect(201);

      await user.put({ weight_kg: 67.9 }).expect(200);
      expect(await weighIns(user.id)).toMatchObject([
        { date: '2026-12-10', weightKg: 67.9 },
      ]);

      clock.set('2026-12-11T08:00:00Z');
      await user.put({ weight_kg: 67.5 }).expect(200);
      expect(await weighIns(user.id)).toMatchObject([
        { date: '2026-12-10', weightKg: 67.9 },
        { date: '2026-12-11', weightKg: 67.5 },
      ]);
      expect((await user.get()).body.weight_kg).toBe(67.5);
    });

    it('refuses null and out-of-range values', async () => {
      const user = await newUser();
      await user.post(onboarding).expect(201);
      const res = await user
        .put({ weight_kg: null, target_weight_kg: 500 })
        .expect(400);
      expect(res.body.weight_kg[0]).toBe('Enter your weight.');
      expect(res.body.target_weight_kg).toEqual([
        'Enter a target between 20 and 400 kg.',
      ]);
      expect((await user.get()).body).toEqual(saved);
    });
  });

  it('goes with the account when it is deleted', async () => {
    const user = await newUser();
    await user.post(onboarding).expect(201);
    await request(http)
      .delete('/api/accounts/account/')
      .set('Authorization', `Bearer ${user.access}`)
      .expect(204);
    expect(await weighIns(user.id)).toEqual([]);
    const profiles = await app
      .get<DataSource>(getDataSourceToken())
      .getRepository(Profile)
      .countBy({ userId: user.id });
    expect(profiles).toBe(0);
  });
});
