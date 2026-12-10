import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { FoodRecognizer } from '../src/food-analysis/food-recognizer.js';
import {
  createTestApp,
  type FakeClock,
  registerAndLogin,
} from './support/test-app.js';

// Shapes are the app's contract: app/src/store/analysis/foodAnalysisApi.ts,
// app/src/store/recommendations/recommendationsApi.ts and app/src/store/types.ts.
const UPLOADS = process.env.UPLOAD_DIR as string;
const jpeg = (marker: string) =>
  Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
    Buffer.from(marker),
  ]);
const injera = {
  food_name: 'Injera',
  quantity: 150,
  unit: 'g',
  calories: 188,
  protein: 6,
  carbohydrates: 39,
  fat: 1.2,
};

describe('Foods, scans and tips (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let clock: FakeClock;
  let n = 0;

  const newUser = async () => {
    const { tokens, user } = await registerAndLogin(http, {
      full_name: 'Meron Alemu',
      email: `scan${++n}@example.com`,
      password: 'password123',
    });
    const as = (r: request.Test) =>
      r
        .set('Authorization', `Bearer ${tokens.access}`)
        .set('X-Timezone', 'Africa/Addis_Ababa');
    return {
      id: user.id,
      get: (url: string) => as(request(http).get(url)),
      post: (url: string, body?: object) =>
        as(request(http).post(url)).send(body),
      patch: (url: string, body: object) =>
        as(request(http).patch(url)).send(body),
      del: (url: string) => as(request(http).delete(url)),
      upload: (bytes: Buffer, name = 'plate.jpg') =>
        as(request(http).post('/api/food-analysis/analyze/')).attach(
          'image',
          bytes,
          name,
        ),
    };
  };

  beforeAll(async () => {
    ({ app, http, clock } = await createTestApp());
  });

  beforeEach(() => {
    clock.set('2026-12-10T09:00:00Z');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/foods/', () => {
    it('finds foods by name or alias, Ethiopian first', async () => {
      const user = await newUser();
      const shiro = await user.get('/api/foods/?q=shiro').expect(200);
      expect(shiro.body[0]).toEqual({
        id: expect.any(Number),
        name: 'Shiro wot',
        aliases: ['shiro'],
        serving_grams: 150,
        ethiopian: true,
        per_100g: { calories: 150, protein: 7, carbs: 15, fat: 7 },
      });
      const lentils = await user.get('/api/foods/?q=Lentil_Stew').expect(200);
      expect(lentils.body.map((f: { name: string }) => f.name)).toContain(
        'Misir wot',
      );
    });

    it('lists Ethiopian staples for an empty search, and caps the count', async () => {
      const user = await newUser();
      const res = await user.get('/api/foods/?limit=5').expect(200);
      expect(res.body).toHaveLength(5);
      expect(res.body.every((f: { ethiopian: boolean }) => f.ethiopian)).toBe(
        true,
      );
      await user.get('/api/foods/?limit=500').expect(400);
      expect((await user.get('/api/foods/?q=100%25')).body).toEqual([]);
    });
  });

  describe('food analysis', () => {
    it('analyzes an uploaded photo and keeps it in history', async () => {
      const user = await newUser();
      const res = await user.upload(jpeg('plate A')).expect(201);
      expect(res.body).toEqual({
        id: expect.any(Number),
        status: 'completed',
        predictions: expect.any(Array),
        detected_food: res.body.predictions[0].label,
        confidence: res.body.predictions[0].confidence,
        estimated_portion_grams: null,
        nutrition: null,
        created_at: expect.any(String),
      });
      expect(res.body.predictions).toHaveLength(4);

      expect(readdirSync(join(UPLOADS, String(user.id)))).toHaveLength(1);
      expect((await user.get('/api/food-analysis/history/')).body).toEqual([
        res.body,
      ]);
      expect(
        (await user.get(`/api/food-analysis/history/${res.body.id}/`)).body,
      ).toEqual(res.body);
    });

    it('refuses a missing photo and files that aren’t photos', async () => {
      const user = await newUser();
      const none = await user.post('/api/food-analysis/analyze/').expect(400);
      expect(none.body).toEqual({ image: ['Add a photo of your meal.'] });
      const pdf = await user
        .upload(Buffer.from('%PDF-1.7 not a photo'), 'plate.jpg')
        .expect(400);
      expect(pdf.body).toEqual({ image: ['Send a JPEG, PNG or WebP photo.'] });
      expect(existsSync(join(UPLOADS, String(user.id)))).toBe(false);
    });

    it('refuses photos over 8 MB', async () => {
      const user = await newUser();
      const huge = Buffer.concat([jpeg('big'), Buffer.alloc(8 * 1024 * 1024)]);
      const res = await user.upload(huge).expect(413);
      expect(res.body).toEqual({ detail: expect.any(String) });
    });

    it('confirm: nutrition for the portion from the food table', async () => {
      const user = await newUser();
      const scan = (await user.upload(jpeg('plate B')).expect(201)).body;

      const res = await user
        .post(`/api/food-analysis/${scan.id}/confirm/`, {
          detected_food: 'shiro',
          estimated_portion_grams: 200,
        })
        .expect(200);
      expect(res.body).toMatchObject({
        status: 'confirmed',
        detected_food: 'shiro',
        estimated_portion_grams: 200,
        nutrition: { calories: 300, protein: 14, carbohydrates: 30, fat: 14 },
      });

      // No portion given: the food's usual serving (Injera: 150 g).
      const serving = await user
        .post(`/api/food-analysis/${scan.id}/confirm/`, {
          detected_food: 'Injera',
        })
        .expect(200);
      expect(serving.body).toMatchObject({
        estimated_portion_grams: 150,
        nutrition: { calories: 188 },
      });

      // A food the table doesn't know: confirmed, no nutrition.
      const unknown = await user
        .post(`/api/food-analysis/${scan.id}/confirm/`, {
          detected_food: 'Grandma’s stew',
          estimated_portion_grams: 250,
        })
        .expect(200);
      expect(unknown.body).toMatchObject({
        status: 'confirmed',
        nutrition: null,
      });
    });

    it('treats another user’s scan as not found', async () => {
      const owner = await newUser();
      const other = await newUser();
      const scan = (await owner.upload(jpeg('plate C')).expect(201)).body;
      await other.get(`/api/food-analysis/history/${scan.id}/`).expect(404);
      const res = await other
        .post(`/api/food-analysis/${scan.id}/confirm/`, {})
        .expect(404);
      expect(res.body).toEqual({ detail: 'Scan not found.' });
    });

    it('deleting the account deletes the photos', async () => {
      const { tokens, user } = await registerAndLogin(http, {
        full_name: 'Gone Soon',
        email: `scan${++n}@example.com`,
        password: 'password123',
      });
      await request(http)
        .post('/api/food-analysis/analyze/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .attach('image', jpeg('plate D'), 'plate.jpg')
        .expect(201);
      expect(existsSync(join(UPLOADS, String(user.id)))).toBe(true);
      await request(http)
        .delete('/api/accounts/account/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .expect(204);
      expect(existsSync(join(UPLOADS, String(user.id)))).toBe(false);
    });
  });

  describe('recommendations', () => {
    it('generates tips from the day, replacing older ones', async () => {
      const user = await newUser();
      const empty = await user
        .post('/api/recommendations/generate/')
        .expect(200);
      expect(empty.body.map((t: { type: string }) => t.type)).toEqual([
        'habit',
        'hydration',
      ]);
      expect(empty.body[0]).toEqual({
        id: expect.any(Number),
        type: 'habit',
        title: 'Log your first meal today',
        message: expect.any(String),
        priority: 'medium',
        is_read: false,
        created_at: '2026-12-10T09:00:00.000Z',
        expires_at: null,
      });

      await user
        .post('/api/meals/', { meal_type: 'breakfast', items: [injera] })
        .expect(201);
      const fresh = await user
        .post('/api/recommendations/generate/')
        .expect(200);
      const types = fresh.body.map((t: { type: string }) => t.type);
      expect(types).toEqual(['calories', 'meal_suggestion', 'hydration']);
      expect(fresh.body[0].title).toBe('1812 kcal left today');
      expect((await user.get('/api/recommendations/')).body).toEqual(
        fresh.body,
      );
    });

    it('marks a tip read or unread; other users’ tips are not found', async () => {
      const user = await newUser();
      const [tip] = (await user.post('/api/recommendations/generate/')).body;
      expect(
        (
          await user
            .patch(`/api/recommendations/${tip.id}/read/`, {})
            .expect(200)
        ).body.is_read,
      ).toBe(true);
      expect(
        (
          await user
            .patch(`/api/recommendations/${tip.id}/read/`, { is_read: false })
            .expect(200)
        ).body.is_read,
      ).toBe(false);
      await user
        .patch(`/api/recommendations/${tip.id}/read/`, { is_read: 'yes' })
        .expect(400);

      const other = await newUser();
      await other.patch(`/api/recommendations/${tip.id}/read/`, {}).expect(404);
    });
  });
});

describe('Food analysis when recognition fails (e2e)', () => {
  it('saves the scan as failed instead of erroring', async () => {
    const { app, http } = await createTestApp({
      override: (builder) =>
        builder.overrideProvider(FoodRecognizer).useValue({
          recognize: () => Promise.reject(new Error('model offline')),
        }),
    });
    try {
      const { tokens } = await registerAndLogin(http);
      const res = await request(http)
        .post('/api/food-analysis/analyze/')
        .set('Authorization', `Bearer ${tokens.access}`)
        .attach('image', jpeg('plate E'), 'plate.jpg')
        .expect(201);
      expect(res.body).toMatchObject({
        status: 'failed',
        predictions: [],
        detected_food: '',
        confidence: null,
      });
    } finally {
      await app.close();
    }
  });
});
