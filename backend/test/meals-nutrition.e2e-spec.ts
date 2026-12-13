import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  createTestApp,
  type FakeClock,
  registerAndLogin,
} from './support/test-app.js';

// Shapes are the app's contract: app/src/store/meals/mealsApi.ts,
// app/src/store/nutrition/nutritionApi.ts and app/src/store/types.ts.
const injera = {
  food_name: 'Injera',
  quantity: 150,
  unit: 'g',
  calories: 188,
  protein: 6,
  carbohydrates: 39,
  fat: 1.2,
};
const shiro = {
  food_name: 'Shiro wot',
  quantity: 180,
  unit: 'g',
  calories: 270,
  protein: 12.6,
  carbohydrates: 27,
  fat: 12.6,
};
const profile = {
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

describe('Meals and nutrition (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let clock: FakeClock;
  let n = 0;

  /** A new signed-in user in Addis Ababa; requests carry their token and zone. */
  const newUser = async () => {
    const { tokens } = await registerAndLogin(http, {
      full_name: 'Abebe Kebede',
      email: `meals${++n}@example.com`,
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
      put: (url: string, body: object) => as(request(http).put(url)).send(body),
      del: (url: string) => as(request(http).delete(url)),
    };
  };

  beforeAll(async () => {
    ({ app, http, clock } = await createTestApp());
  });

  beforeEach(() => {
    clock.set('2026-12-10T09:00:00Z'); // noon in Addis Ababa
  });

  afterAll(async () => {
    await app.close();
  });

  describe('meals', () => {
    it('need a signed-in user', async () => {
      await request(http).get('/api/meals/').expect(401);
    });

    it('creates a meal and returns it in the app’s shape', async () => {
      const user = await newUser();
      const res = await user
        .post('/api/meals/', {
          meal_type: 'lunch',
          consumed_at: '2026-12-10T10:00:00.000Z',
          notes: 'With family',
          items: [injera, shiro],
        })
        .expect(201);
      expect(res.body).toEqual({
        id: expect.any(Number),
        meal_type: 'lunch',
        consumed_at: '2026-12-10T10:00:00.000Z',
        notes: 'With family',
        items: [
          { id: expect.any(Number), ...injera },
          { id: expect.any(Number), ...shiro },
        ],
        created_at: expect.any(String),
        updated_at: expect.any(String),
      });
      const fetched = await user.get(`/api/meals/${res.body.id}/`).expect(200);
      expect(fetched.body).toEqual(res.body);
    });

    it('defaults to now and files the meal under the user’s local day', async () => {
      clock.set('2026-12-09T21:30:00Z'); // 00:30 on the 10th in Addis Ababa
      const user = await newUser();
      const created = await user
        .post('/api/meals/', { meal_type: 'snack', items: [injera] })
        .expect(201);
      expect(created.body.consumed_at).toBe('2026-12-09T21:30:00.000Z');
      expect(created.body.notes).toBe('');

      expect(
        (await user.get('/api/meals/?date=2026-12-10').expect(200)).body,
      ).toHaveLength(1);
      expect(
        (await user.get('/api/meals/?date=2026-12-09').expect(200)).body,
      ).toHaveLength(0);
    });

    it('lists newest first and filters by day or range', async () => {
      const user = await newUser();
      for (const at of [
        '2026-12-08T06:00:00Z',
        '2026-12-09T06:00:00Z',
        '2026-12-10T06:00:00Z',
      ]) {
        await user
          .post('/api/meals/', {
            meal_type: 'breakfast',
            consumed_at: at,
            items: [injera],
          })
          .expect(201);
      }
      const all = await user.get('/api/meals/').expect(200);
      expect(
        all.body.map((m: { consumed_at: string }) => m.consumed_at),
      ).toEqual([
        '2026-12-10T06:00:00.000Z',
        '2026-12-09T06:00:00.000Z',
        '2026-12-08T06:00:00.000Z',
      ]);
      expect(
        (await user.get('/api/meals/?from=2026-12-09&to=2026-12-10')).body,
      ).toHaveLength(2);
      expect((await user.get('/api/meals/?from=2026-12-10')).body).toHaveLength(
        1,
      );
      expect((await user.get('/api/meals/?to=2026-12-08')).body).toHaveLength(
        1,
      );

      const bad = await user.get('/api/meals/?date=2026-02-30').expect(400);
      expect(bad.body).toEqual({ date: ['Use a date like 2026-12-10.'] });
    });

    it('explains invalid meals', async () => {
      const user = await newUser();
      const empty = await user
        .post('/api/meals/', { meal_type: 'lunch', items: [] })
        .expect(400);
      expect(empty.body).toEqual({ items: ['Add at least one food.'] });

      const bad = await user
        .post('/api/meals/', {
          meal_type: 'brunch',
          items: [{ ...injera, calories: -1, food_name: '' }],
        })
        .expect(400);
      expect(bad.body).toEqual({
        meal_type: ['Choose breakfast, lunch, dinner or snack.'],
        'items.0.food_name': ['Give each food a name (up to 100 characters).'],
        'items.0.calories': ['Calories can’t be negative.'],
      });
    });

    it('updates only what was sent; items replace the list', async () => {
      const user = await newUser();
      const created = (
        await user
          .post('/api/meals/', { meal_type: 'lunch', items: [injera, shiro] })
          .expect(201)
      ).body;

      clock.set('2026-12-10T10:00:00Z');
      const renamed = await user
        .put(`/api/meals/${created.id}/`, { notes: 'Edited' })
        .expect(200);
      expect(renamed.body).toMatchObject({
        meal_type: 'lunch',
        notes: 'Edited',
        items: created.items,
      });
      expect(renamed.body.updated_at).not.toBe(created.updated_at);

      const replaced = await user
        .put(`/api/meals/${created.id}/`, {
          items: [{ ...shiro, quantity: 90, calories: 135 }],
        })
        .expect(200);
      expect(replaced.body.items).toEqual([
        { id: expect.any(Number), ...shiro, quantity: 90, calories: 135 },
      ]);

      await user
        .put(`/api/meals/${created.id}/`, { meal_type: null })
        .expect(400);
    });

    it('treats another user’s meal, and a malformed id, as not found', async () => {
      const owner = await newUser();
      const other = await newUser();
      const meal = (
        await owner.post('/api/meals/', {
          meal_type: 'dinner',
          items: [injera],
        })
      ).body;

      const res = await other.get(`/api/meals/${meal.id}/`).expect(404);
      expect(res.body).toEqual({ detail: 'Meal not found.' });
      await other
        .put(`/api/meals/${meal.id}/`, { notes: 'mine now' })
        .expect(404);
      await other.del(`/api/meals/${meal.id}/`).expect(404);
      await owner.get('/api/meals/abc/').expect(404);

      expect((await owner.get(`/api/meals/${meal.id}/`)).body.notes).toBe('');
    });

    it('deletes a meal', async () => {
      const user = await newUser();
      const meal = (
        await user.post('/api/meals/', { meal_type: 'dinner', items: [injera] })
      ).body;
      await user.del(`/api/meals/${meal.id}/`).expect(204);
      await user.get(`/api/meals/${meal.id}/`).expect(404);
      await user.del(`/api/meals/${meal.id}/`).expect(404);
    });
  });

  describe('nutrition', () => {
    it('uses default goals before onboarding and sums the day', async () => {
      const user = await newUser();
      await user
        .post('/api/meals/', { meal_type: 'lunch', items: [injera, shiro] })
        .expect(201);
      const res = await user.get('/api/nutrition/daily/').expect(200);
      expect(res.body).toEqual({
        date: '2026-12-10',
        calorie_goal: 2000,
        calories_consumed: 458,
        calories_remaining: 1542,
        protein_goal: 100,
        protein_consumed: 18.6,
        protein_remaining: 81.4,
        carbs_goal: 250,
        carbs_consumed: 66,
        carbs_remaining: 184,
        fat_goal: 65,
        fat_consumed: 13.8,
        fat_remaining: 51.2,
      });
      expect((await user.get('/api/nutrition/summary/')).body).toEqual(
        res.body,
      );
    });

    it('uses the profile’s targets and goes negative when over', async () => {
      const user = await newUser();
      await user.post('/api/accounts/profile/', profile).expect(201);
      const big = {
        ...injera,
        calories: 1500.4,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      };
      await user
        .post('/api/meals/', { meal_type: 'dinner', items: [big] })
        .expect(201);
      const res = await user
        .get('/api/nutrition/daily/?date=2026-12-10')
        .expect(200);
      expect(res.body).toMatchObject({
        calorie_goal: 1420,
        calories_consumed: 1500,
        calories_remaining: -80,
        protein_goal: 109,
      });
    });

    it('counts a meal on the user’s local day', async () => {
      clock.set('2026-12-09T21:30:00Z'); // 00:30 on the 10th in Addis Ababa
      const user = await newUser();
      await user
        .post('/api/meals/', { meal_type: 'snack', items: [injera] })
        .expect(201);
      expect((await user.get('/api/nutrition/daily/')).body).toMatchObject({
        date: '2026-12-10',
        calories_consumed: 188,
      });
      expect(
        (await user.get('/api/nutrition/daily/?date=2026-12-09')).body
          .calories_consumed,
      ).toBe(0);
    });

    it('history: one entry per day, oldest first, last 7 days by default', async () => {
      const user = await newUser();
      await user
        .post('/api/meals/', {
          meal_type: 'lunch',
          consumed_at: '2026-12-08T10:00:00Z',
          items: [injera],
        })
        .expect(201);
      await user
        .post('/api/meals/', { meal_type: 'lunch', items: [shiro] })
        .expect(201);

      const res = await user.get('/api/nutrition/history/').expect(200);
      expect(res.body.map((d: { date: string }) => d.date)).toEqual([
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
        '2026-12-07',
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
      ]);
      expect(
        res.body.map((d: { calories_consumed: number }) => d.calories_consumed),
      ).toEqual([0, 0, 0, 0, 188, 0, 270]);

      const range = await user
        .get('/api/nutrition/history/?from=2026-12-08&to=2026-12-09')
        .expect(200);
      expect(range.body).toHaveLength(2);
    });

    it('history: refuses backwards ranges and more than 366 days', async () => {
      const user = await newUser();
      const backwards = await user
        .get('/api/nutrition/history/?from=2026-12-10&to=2026-12-01')
        .expect(400);
      expect(backwards.body).toEqual({
        from: ['Start date must be on or before the end date.'],
      });
      await user
        .get('/api/nutrition/history/?from=2025-12-10&to=2026-12-10')
        .expect(200);
      await user
        .get('/api/nutrition/history/?from=2025-01-01&to=2026-12-10')
        .expect(400);
    });

    it('keeps each past day’s targets when the profile or weight changes', async () => {
      const user = await newUser();
      const goalOn = async (date: string) =>
        (await user.get(`/api/nutrition/daily/?date=${date}`).expect(200)).body
          .calorie_goal as number;

      clock.set('2026-12-01T09:00:00Z');
      await user.post('/api/accounts/profile/', profile).expect(201);
      const onboarding = await goalOn('2026-12-01');

      // Days before onboarding use the earliest targets known.
      expect(await goalOn('2026-11-20')).toBe(onboarding);

      clock.set('2026-12-05T09:00:00Z');
      await user
        .put('/api/accounts/profile/', { goal: 'maintain_weight' })
        .expect(200);
      const maintain = await goalOn('2026-12-05');
      expect(maintain).toBeGreaterThan(onboarding);

      clock.set('2026-12-08T09:00:00Z');
      await user.post('/api/tracking/weight/', { weight_kg: 80 }).expect(201);
      const heavier = await goalOn('2026-12-08');
      expect(heavier).toBeGreaterThan(maintain);

      const history = await user
        .get('/api/nutrition/history/?from=2026-12-03&to=2026-12-09')
        .expect(200);
      expect(
        history.body.map((d: { calorie_goal: number }) => d.calorie_goal),
      ).toEqual([
        onboarding,
        onboarding,
        maintain,
        maintain,
        maintain,
        heavier,
        heavier,
      ]);
    });
  });
});
