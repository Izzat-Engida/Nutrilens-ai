import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  createTestApp,
  type FakeClock,
  registerAndLogin,
} from './support/test-app.js';

// Shapes are the app's contract: app/src/store/tracking/trackingApi.ts.
const profile = {
  goal: 'lose_weight',
  gender: 'Female',
  age: 29,
  height_cm: 163,
  weight_kg: 70,
  activity_level: 'lightly_active',
  target_weight_kg: 62,
  pace: 'Steady',
  unit_system: 'metric',
};

describe('Weight tracking (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let clock: FakeClock;
  let n = 0;

  const newUser = async () => {
    const { tokens } = await registerAndLogin(http, {
      full_name: 'Hana Girma',
      email: `weights${++n}@example.com`,
      password: 'password123',
    });
    const as = (r: request.Test) =>
      r
        .set('Authorization', `Bearer ${tokens.access}`)
        .set('X-Timezone', 'Africa/Addis_Ababa');
    return {
      get: (url: string) => as(request(http).get(url)),
      post: (url: string, body: object) =>
        as(request(http).post(url)).send(body),
      patch: (url: string, body: object) =>
        as(request(http).patch(url)).send(body),
      put: (url: string, body: object) => as(request(http).put(url)).send(body),
      del: (url: string) => as(request(http).delete(url)),
    };
  };

  beforeAll(async () => {
    ({ app, http, clock } = await createTestApp());
  });

  beforeEach(() => {
    clock.set('2026-12-10T06:00:00Z'); // 09:00 in Addis Ababa
  });

  afterAll(async () => {
    await app.close();
  });

  it('needs a signed-in user', async () => {
    await request(http).get('/api/tracking/progress/').expect(401);
  });

  it('logs today’s weight and keeps the profile weight in step', async () => {
    const user = await newUser();
    await user.post('/api/accounts/profile/', profile).expect(201);

    const res = await user
      .post('/api/tracking/weight/', { weight_kg: 69.4 })
      .expect(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      weight_kg: 69.4,
      date: '2026-12-10',
      created_at: '2026-12-10T06:00:00.000Z',
    });
    expect((await user.get('/api/accounts/profile/')).body.weight_kg).toBe(
      69.4,
    );
  });

  it('replaces the day’s weight when logged again (same entry)', async () => {
    const user = await newUser();
    const first = (
      await user.post('/api/tracking/weight/', { weight_kg: 70 }).expect(201)
    ).body;
    clock.set('2026-12-10T15:00:00Z');
    const second = (
      await user.post('/api/tracking/weight/', { weight_kg: 69.8 }).expect(201)
    ).body;
    expect(second).toEqual({
      ...first,
      weight_kg: 69.8,
      created_at: '2026-12-10T15:00:00.000Z',
    });
    expect((await user.get('/api/tracking/weight/')).body).toHaveLength(1);
  });

  it('accepts past days, refuses future ones, and lists newest first', async () => {
    const user = await newUser();
    await user
      .post('/api/tracking/weight/', { weight_kg: 71, date: '2026-12-01' })
      .expect(201);
    await user
      .post('/api/tracking/weight/', { weight_kg: 70, date: '2026-12-08' })
      .expect(201);
    const future = await user
      .post('/api/tracking/weight/', { weight_kg: 69, date: '2026-12-11' })
      .expect(400);
    expect(future.body).toEqual({
      date: ['You can’t log a weight for a future day.'],
    });

    const list = await user.get('/api/tracking/weight/').expect(200);
    expect(list.body.map((e: { date: string }) => e.date)).toEqual([
      '2026-12-08',
      '2026-12-01',
    ]);
  });

  it('explains invalid weights', async () => {
    const user = await newUser();
    const res = await user
      .post('/api/tracking/weight/', { weight_kg: 5, date: 'yesterday' })
      .expect(400);
    expect(res.body).toEqual({
      weight_kg: ['Enter a weight between 20 and 400 kg.'],
      date: ['Use a date like 2026-12-10.'],
    });
    await user.post('/api/tracking/weight/', {}).expect(400);
  });

  it('edits and deletes entries; the profile follows the newest one', async () => {
    const user = await newUser();
    await user.post('/api/accounts/profile/', profile).expect(201); // weigh-in on 12-10: 70
    const older = (
      await user
        .post('/api/tracking/weight/', { weight_kg: 72, date: '2026-12-03' })
        .expect(201)
    ).body;

    const edited = await user
      .patch(`/api/tracking/weight/${older.id}/`, { weight_kg: 71.5 })
      .expect(200);
    expect(edited.body).toMatchObject({
      id: older.id,
      weight_kg: 71.5,
      date: '2026-12-03',
    });
    expect((await user.get('/api/accounts/profile/')).body.weight_kg).toBe(70);

    const clash = await user
      .patch(`/api/tracking/weight/${older.id}/`, { date: '2026-12-10' })
      .expect(400);
    expect(clash.body).toEqual({
      date: [
        'You already logged a weight for that day. Edit that one instead.',
      ],
    });

    const today = (await user.get('/api/tracking/weight/')).body[0];
    await user.del(`/api/tracking/weight/${today.id}/`).expect(204);
    expect((await user.get('/api/accounts/profile/')).body.weight_kg).toBe(
      71.5,
    );
    await user.del(`/api/tracking/weight/${today.id}/`).expect(404);
  });

  it('treats another user’s entry, and a malformed id, as not found', async () => {
    const owner = await newUser();
    const other = await newUser();
    const entry = (await owner.post('/api/tracking/weight/', { weight_kg: 70 }))
      .body;
    const res = await other
      .patch(`/api/tracking/weight/${entry.id}/`, { weight_kg: 50 })
      .expect(404);
    expect(res.body).toEqual({ detail: 'Entry not found.' });
    await other.del(`/api/tracking/weight/${entry.id}/`).expect(404);
    await owner
      .patch('/api/tracking/weight/abc/', { weight_kg: 50 })
      .expect(404);
    expect((await owner.get('/api/tracking/weight/')).body[0].weight_kg).toBe(
      70,
    );
  });

  it('reports progress towards the target', async () => {
    const user = await newUser();
    await user
      .post('/api/accounts/profile/', { ...profile, weight_kg: 74 })
      .expect(201); // 12-10: 74
    await user
      .post('/api/tracking/weight/', { weight_kg: 74, date: '2026-11-01' })
      .expect(201);
    await user
      .post('/api/tracking/weight/', { weight_kg: 70, date: '2026-12-10' })
      .expect(201);

    const res = await user.get('/api/tracking/progress/').expect(200);
    expect(res.body).toEqual({
      current_weight: 70,
      starting_weight: 74,
      lowest_weight: 70,
      highest_weight: 74,
      total_change: -4,
      target_weight: 62,
      target_progress_percent: 33,
      entries_count: 2,
      history: [
        {
          id: expect.any(Number),
          weight_kg: 74,
          date: '2026-11-01',
          created_at: expect.any(String),
        },
        {
          id: expect.any(Number),
          weight_kg: 70,
          date: '2026-12-10',
          created_at: expect.any(String),
        },
      ],
    });
  });

  it('reports empty progress for a new user', async () => {
    const user = await newUser();
    const res = await user.get('/api/tracking/progress/').expect(200);
    expect(res.body).toMatchObject({
      current_weight: null,
      entries_count: 0,
      history: [],
    });
  });

  describe('water', () => {
    it('adds glasses to today, takes them back, never below zero', async () => {
      const user = await newUser();
      expect((await user.get('/api/tracking/water/').expect(200)).body).toEqual(
        {
          date: '2026-12-10',
          total_ml: 0,
          goal_ml: 2000,
          glass_ml: 250,
        },
      );
      await user.post('/api/tracking/water/', { amount_ml: 250 }).expect(200);
      const two = await user
        .post('/api/tracking/water/', { amount_ml: 250 })
        .expect(200);
      expect(two.body).toMatchObject({ date: '2026-12-10', total_ml: 500 });

      await user.post('/api/tracking/water/', { amount_ml: -250 }).expect(200);
      const none = await user
        .post('/api/tracking/water/', { amount_ml: -750 })
        .expect(200);
      expect(none.body.total_ml).toBe(0);
    });

    it('counts the user’s local day, and starts fresh the next day', async () => {
      const user = await newUser();
      await user.post('/api/tracking/water/', { amount_ml: 500 }).expect(200);
      // 23:30 in Addis Ababa is still the 10th there (20:30 UTC).
      clock.set('2026-12-10T20:30:00Z');
      await user.post('/api/tracking/water/', { amount_ml: 250 }).expect(200);
      clock.set('2026-12-11T06:00:00Z');
      expect((await user.get('/api/tracking/water/')).body).toMatchObject({
        date: '2026-12-11',
        total_ml: 0,
      });
      expect(
        (await user.get('/api/tracking/water/?date=2026-12-10')).body.total_ml,
      ).toBe(750);
      await user.get('/api/tracking/water/?date=2026-12-12').expect(400);
    });

    it('sets the goal from the user’s weight', async () => {
      const user = await newUser();
      await user.post('/api/accounts/profile/', profile).expect(201);
      // 70 kg × 35 ml = 2,450 ml, rounded to whole 250 ml glasses.
      expect((await user.get('/api/tracking/water/')).body.goal_ml).toBe(2500);
    });

    it('lists each day of a range, days without water as 0', async () => {
      const user = await newUser();
      clock.set('2026-12-08T06:00:00Z');
      await user.post('/api/tracking/water/', { amount_ml: 750 }).expect(200);
      clock.set('2026-12-10T06:00:00Z');
      await user.post('/api/tracking/water/', { amount_ml: 250 }).expect(200);

      const week = await user.get('/api/tracking/water/history/').expect(200);
      expect(week.body).toHaveLength(7);
      expect(week.body[0]).toEqual({
        date: '2026-12-04',
        total_ml: 0,
        goal_ml: 2000,
        glass_ml: 250,
      });
      expect(
        week.body.map((d: { total_ml: number }) => d.total_ml).slice(-3),
      ).toEqual([750, 0, 250]);

      const range = await user
        .get('/api/tracking/water/history/?from=2026-12-08&to=2026-12-09')
        .expect(200);
      expect(range.body.map((d: { date: string }) => d.date)).toEqual([
        '2026-12-08',
        '2026-12-09',
      ]);
      await user
        .get('/api/tracking/water/history/?from=2026-12-10&to=2026-12-01')
        .expect(400);
      await user
        .get('/api/tracking/water/history/?from=2024-01-01&to=2026-12-10')
        .expect(400);
    });

    it('uses the goal the user set, and goes back to automatic with null', async () => {
      const user = await newUser();
      await user.post('/api/accounts/profile/', profile).expect(201);
      const set = await user
        .put('/api/accounts/profile/', { water_goal_ml: 3000 })
        .expect(200);
      expect(set.body.profile.water_goal_ml).toBe(3000);
      expect((await user.get('/api/tracking/water/')).body.goal_ml).toBe(3000);

      const auto = await user
        .put('/api/accounts/profile/', { water_goal_ml: null })
        .expect(200);
      expect(auto.body.profile.water_goal_ml).toBeNull();
      expect((await user.get('/api/tracking/water/')).body.goal_ml).toBe(2500);

      for (const water_goal_ml of [100, 7000, 1500.5]) {
        await user.put('/api/accounts/profile/', { water_goal_ml }).expect(400);
      }
    });

    it('refuses amounts that aren’t whole, zero or too large', async () => {
      const user = await newUser();
      for (const amount_ml of [0, 12.5, 2001, -2001, '250']) {
        await user.post('/api/tracking/water/', { amount_ml }).expect(400);
      }
      await request(http).get('/api/tracking/water/').expect(401);
    });
  });
});
