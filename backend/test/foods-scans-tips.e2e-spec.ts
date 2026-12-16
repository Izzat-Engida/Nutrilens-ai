import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { getRepositoryToken } from '@nestjs/typeorm';
import sharp from 'sharp';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  FoodRecognizer,
  type MealInput,
  type RecognizedItem,
  RecognizerBusyError,
} from '../src/food-analysis/food-recognizer.js';
import { FoodAnalysis } from '../src/food-analysis/food-analysis.entity.js';
import { ScanPhotoCleanupService } from '../src/food-analysis/scan-photo-cleanup.service.js';
import type { Repository } from 'typeorm';
import {
  createTestApp,
  type FakeClock,
  registerAndLogin,
} from './support/test-app.js';


const UPLOADS = process.env.UPLOAD_DIR as string;
// A real 8×8 JPEG; the marker after its end (ignored by decoders) makes each
// test photo different, so the stand-in recogniser's guesses differ too.
const TINY_JPEG = await sharp({
  create: { width: 8, height: 8, channels: 3, background: '#c86432' },
})
  .jpeg()
  .toBuffer();
const jpeg = (marker: string) =>
  Buffer.concat([TINY_JPEG, Buffer.from(marker)]);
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

  describe('food analysis (stand-in recogniser)', () => {
    it('analyzes a photo and keeps it in history', async () => {
      const user = await newUser();
      const res = await user.upload(jpeg('plate A')).expect(201);
      expect(res.body).toEqual({
        id: expect.any(Number),
        status: 'completed',
        failure_reason: null,
        has_image: true,
        description: null,
        barcode: null,
        items: expect.any(Array),
        nutrition: expect.objectContaining({ calories: expect.any(Number) }),
        created_at: expect.any(String),
      });
      expect(res.body.items[0]).toEqual({
        name: expect.any(String),
        confidence: expect.any(Number),
        grams: expect.any(Number),
        nutrition: {
          calories: expect.any(Number),
          protein: expect.any(Number),
          carbohydrates: expect.any(Number),
          fat: expect.any(Number),
        },
        nutrition_source: 'food_table',
        alternatives: expect.any(Array),
      });

      expect(readdirSync(join(UPLOADS, String(user.id)))).toHaveLength(1);
      expect((await user.get('/api/food-analysis/history/')).body).toEqual([
        res.body,
      ]);
      expect(
        (await user.get(`/api/food-analysis/history/${res.body.id}/`)).body,
      ).toEqual(res.body);
    });

    it('analyzes a description alone, or a photo with a description', async () => {
      const user = await newUser();
      const text = await user
        .post('/api/food-analysis/analyze/', {
          description: '  2 boiled eggs and toast ',
        })
        .expect(201);
      expect(text.body).toMatchObject({
        status: 'completed',
        has_image: false,
        description: '2 boiled eggs and toast',
      });
      expect(existsSync(join(UPLOADS, String(user.id)))).toBe(false);

      const both = await user
        .upload(jpeg('plate F'))
        .field('description', 'lentil soup, one bowl')
        .expect(201);
      expect(both.body).toMatchObject({
        has_image: true,
        description: 'lentil soup, one bowl',
      });
    });

    it('refuses nothing to analyze, files that aren’t photos and long descriptions', async () => {
      const user = await newUser();
      const none = await user.post('/api/food-analysis/analyze/').expect(400);
      expect(none.body).toEqual({
        image: ['Add a photo of your meal, or describe what you ate.'],
      });
      const blank = await user
        .post('/api/food-analysis/analyze/', { description: '   ' })
        .expect(400);
      expect(blank.body).toEqual(none.body);
      const pdf = await user
        .upload(Buffer.from('%PDF-1.7 not a photo'), 'plate.jpg')
        .expect(400);
      expect(pdf.body).toEqual({ image: ['Send a JPEG, PNG or WebP photo.'] });
      expect(existsSync(join(UPLOADS, String(user.id)))).toBe(false);
      const long = await user
        .post('/api/food-analysis/analyze/', { description: 'x'.repeat(501) })
        .expect(400);
      expect(long.body).toEqual({
        description: ['Keep the description under 500 characters.'],
      });
    });

    it('refuses a file that looks like a photo but can’t be opened', async () => {
      const owner = await newUser();
      const fake = Buffer.concat([
        Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
        Buffer.from('not really a jpeg'),
      ]);
      const res = await owner.upload(fake).expect(400);
      expect(res.body).toEqual({
        image: ['That photo couldn’t be opened. Try another one.'],
      });
    });

    it('stores a large photo shrunk to a JPEG', async () => {
      const owner = await newUser();
      const big = await sharp({
        create: { width: 3000, height: 2000, channels: 3, background: '#4a7' },
      })
        .png()
        .toBuffer();
      const scan = (await owner.upload(big, 'plate.png').expect(201)).body;
      const photo = await owner
        .get(`/api/food-analysis/${scan.id}/image/`)
        .buffer(true)
        .expect(200);
      expect(photo.headers['content-type']).toBe('image/jpeg');
      const meta = await sharp(Buffer.from(photo.body)).metadata();
      expect([meta.width, meta.height]).toEqual([1280, 853]);
    });

    it('refuses photos over 8 MB', async () => {
      const user = await newUser();
      const huge = Buffer.concat([jpeg('big'), Buffer.alloc(8 * 1024 * 1024)]);
      const res = await user.upload(huge).expect(413);
      expect(res.body).toEqual({ detail: expect.any(String) });
    });

    it('serves a scan’s photo to its owner only', async () => {
      const owner = await newUser();
      const other = await newUser();
      const scan = (await owner.upload(jpeg('plate P')).expect(201)).body;
      const photo = await owner
        .get(`/api/food-analysis/${scan.id}/image/`)
        .buffer(true)
        .expect(200);
      expect(photo.headers['content-type']).toBe('image/jpeg');
      expect(Buffer.from(photo.body)).toEqual(jpeg('plate P'));
      await other.get(`/api/food-analysis/${scan.id}/image/`).expect(404);

      const text = await owner
        .post('/api/food-analysis/analyze/', { description: 'two eggs' })
        .expect(201);
      const none = await owner
        .get(`/api/food-analysis/${text.body.id}/image/`)
        .expect(404);
      expect(none.body).toEqual({ detail: 'Photo not found.' });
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
      await other
        .post(`/api/food-analysis/${scan.id}/reanalyze/`, {
          description: 'soup',
        })
        .expect(404);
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

  describe('old scan photos', () => {
    it('deletes photos older than 90 days and keeps the scans', async () => {
      const owner = await newUser();
      const old = (await owner.upload(jpeg('plate O')).expect(201)).body;
      const recent = (await owner.upload(jpeg('plate R')).expect(201)).body;
      const analyses = app.get<Repository<FoodAnalysis>>(
        getRepositoryToken(FoodAnalysis),
      );
      const now = clock.now().getTime();
      const daysAgo = (days: number) =>
        new Date(now - days * 24 * 60 * 60 * 1000);
      await analyses.update({ id: old.id }, { createdAt: daysAgo(91) });
      await analyses.update({ id: recent.id }, { createdAt: daysAgo(89) });
      const oldFile = join(
        UPLOADS,
        (await analyses.findOneByOrFail({ id: old.id })).imagePath!,
      );
      expect(existsSync(oldFile)).toBe(true);

      const cleanup = app.get(ScanPhotoCleanupService);
      expect(await cleanup.removeOldPhotos()).toBeGreaterThanOrEqual(1);

      expect(existsSync(oldFile)).toBe(false);
      const oldScan = await owner
        .get(`/api/food-analysis/history/${old.id}/`)
        .expect(200);
      expect(oldScan.body).toMatchObject({
        has_image: false,
        items: old.items,
      });
      await owner.get(`/api/food-analysis/${old.id}/image/`).expect(404);
      await owner.get(`/api/food-analysis/${recent.id}/image/`).expect(200);

    
      expect(await cleanup.removeOldPhotos()).toBe(0);
    });
  });

  describe('barcode scans (stand-in products)', () => {
    it('turns a barcode into one item: a serving with the label’s nutrition', async () => {
      const user = await newUser();
      const res = await user
        .post('/api/food-analysis/barcode/', { barcode: '6161100600013' })
        .expect(201);
      expect(res.body).toMatchObject({
        status: 'completed',
        failure_reason: null,
        has_image: false,
        barcode: '6161100600013',
        items: [
          {
            name: 'Ambo Sparkling water',
            confidence: 1,
            grams: 500,
            nutrition: { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
            nutrition_source: 'barcode',
            alternatives: [],
          },
        ],
      });

      // No serving on the pack: 100 g. Confirming another portion scales the label.
      const bar = await user
        .post('/api/food-analysis/barcode/', { barcode: '5000159484695' })
        .expect(201);
      expect(bar.body.items[0]).toMatchObject({ grams: 100 });
      const saved = await user
        .post(`/api/food-analysis/${bar.body.id}/confirm/`, {
          items: [{ name: 'Chocolate bar', grams: 45 }],
        })
        .expect(200);
      expect(saved.body.items[0]).toMatchObject({
        grams: 45,
        nutrition: {
          calories: 234,
          protein: 2.9,
          carbohydrates: 26.1,
          fat: 12.6,
        },
        nutrition_source: 'barcode',
      });
    });

    it('saves an unknown product as not recognised', async () => {
      const user = await newUser();
      const res = await user
        .post('/api/food-analysis/barcode/', { barcode: '0000000000000' })
        .expect(201);
      expect(res.body).toMatchObject({
        status: 'failed',
        failure_reason: 'unrecognized',
        barcode: '0000000000000',
        items: [],
      });
    });

    it('refuses something that isn’t a barcode', async () => {
      const user = await newUser();
      const res = await user
        .post('/api/food-analysis/barcode/', { barcode: '12ab' })
        .expect(400);
      expect(res.body).toEqual({
        barcode: [
          'That barcode can’t be read. Try again, or describe the food.',
        ],
      });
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

describe('Food analysis with a known recogniser answer (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let answer: () => Promise<RecognizedItem[]>;
  const recognize = vi.fn((_input: MealInput) => answer());


  const plate: RecognizedItem[] = [
    {
      name: 'shiro',
      confidence: 0.9,
      grams: 200,
      nutrition: { calories: 1, protein: 1, carbohydrates: 1, fat: 1 },
      alternatives: ['Misir wot'],
    },
    {
      name: 'Lentil soup',
      confidence: 0.7,
      grams: 300,
      nutrition: { calories: 240, protein: 14, carbohydrates: 36, fat: 5 },
      alternatives: [],
    },
  ];

  let signedIn = 0;
  const signIn = async () => {
    const { tokens } = await registerAndLogin(http, {
      full_name: 'Abebe Kebede',
      email: `known${++signedIn}@example.com`,
      password: 'password123',
    });
    const auth = (r: request.Test) =>
      r.set('Authorization', `Bearer ${tokens.access}`);
    return {
      upload: (bytes: Buffer) =>
        auth(request(http).post('/api/food-analysis/analyze/')).attach(
          'image',
          bytes,
          'plate.jpg',
        ),
      post: (url: string, body?: object) =>
        auth(request(http).post(url)).send(body),
    };
  };

  beforeAll(async () => {
    ({ app, http } = await createTestApp({
      override: (builder) =>
        builder.overrideProvider(FoodRecognizer).useValue({ recognize }),
    }));
  });

  beforeEach(() => {
    answer = () => Promise.resolve(plate);
    recognize.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('uses the food table’s nutrition where it can, the estimate elsewhere', async () => {
    const user = await signIn();
    const res = await user.upload(jpeg('plate G')).expect(201);
    expect(recognize).toHaveBeenCalledWith({
      image: { bytes: jpeg('plate G'), mimeType: 'image/jpeg' },
      description: null,
    });
    expect(res.body.items).toEqual([
      {
        name: 'Shiro wot',
        confidence: 0.9,
        grams: 200,
        nutrition: { calories: 300, protein: 14, carbohydrates: 30, fat: 14 },
        nutrition_source: 'food_table',
        alternatives: ['Misir wot'],
      },
      {
        name: 'Lentil soup',
        confidence: 0.7,
        grams: 300,
        nutrition: { calories: 240, protein: 14, carbohydrates: 36, fat: 5 },
        nutrition_source: 'ai',
        alternatives: [],
      },
    ]);
    expect(res.body.nutrition).toEqual({
      calories: 540,
      protein: 28,
      carbohydrates: 66,
      fat: 19,
    });
  });

  it('confirm: the foods as checked, with nutrition for each portion', async () => {
    const user = await signIn();
    const scan = (await user.upload(jpeg('plate H')).expect(201)).body;
    const url = `/api/food-analysis/${scan.id}/confirm/`;

    const res = await user
      .post(url, {
        items: [
          { name: 'Lentil soup', grams: 150 },
          { name: 'injera', grams: 150 },
        ],
      })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'confirmed',
      items: [
        {
          name: 'Lentil soup',
          grams: 150,
          confidence: 0.7,
          nutrition: { calories: 120, protein: 7, carbohydrates: 18, fat: 2.5 },
          nutrition_source: 'ai',
        },
        {
          name: 'injera',
          grams: 150,
          confidence: null,
          nutrition: { calories: 188, protein: 6, carbohydrates: 39, fat: 1.2 },
          nutrition_source: 'food_table',
        },
      ],
      nutrition: { calories: 308, protein: 13, carbohydrates: 57, fat: 3.7 },
    });

    // A food with no known nutrition is refused, and nothing changes.
    const unknown = await user
      .post(url, { items: [{ name: 'Grandma’s stew', grams: 250 }] })
      .expect(400);
    expect(unknown.body).toEqual({
      items: [
        'We don’t have nutrition for “Grandma’s stew”. Pick a food from the list, or try again with a hint.',
      ],
    });
    await user.post(url, { items: [] }).expect(400);
    await user.post(url, { items: [{ name: 'Rice', grams: 0 }] }).expect(400);
  });

  it('confirm with no foods given keeps the recognised ones', async () => {
    const user = await signIn();
    const scan = (await user.upload(jpeg('plate I')).expect(201)).body;
    const res = await user
      .post(`/api/food-analysis/${scan.id}/confirm/`, {})
      .expect(200);
    expect(res.body.status).toBe('confirmed');
    expect(res.body.items).toEqual(scan.items);
  });

  it('reanalyze: same photo plus the hint; not once the meal is saved', async () => {
    const user = await signIn();
    answer = () => Promise.resolve([]);
    const scan = (await user.upload(jpeg('plate K')).expect(201)).body;
    expect(scan).toMatchObject({
      status: 'failed',
      failure_reason: 'unrecognized',
      items: [],
      nutrition: null,
    });

    answer = () => Promise.resolve(plate);
    const url = `/api/food-analysis/${scan.id}/reanalyze/`;
    const res = await user
      .post(url, { description: ' shiro with lentil soup ' })
      .expect(200);
    expect(recognize).toHaveBeenLastCalledWith({
      image: { bytes: jpeg('plate K'), mimeType: 'image/jpeg' },
      description: 'shiro with lentil soup',
    });
    expect(res.body).toMatchObject({
      id: scan.id,
      status: 'completed',
      failure_reason: null,
      description: 'shiro with lentil soup',
    });
    expect(res.body.items).toHaveLength(2);

    await user.post(url, {}).expect(400);
    await user.post(`/api/food-analysis/${scan.id}/confirm/`, {}).expect(200);
    const saved = await user.post(url, { description: 'soup' }).expect(409);
    expect(saved.body).toEqual({
      detail: 'This meal is already saved, so it can’t be analysed again.',
    });
  });

  it('saves the scan as failed when recognition breaks or is busy', async () => {
    const user = await signIn();
    answer = () => Promise.reject(new Error('model offline'));
    expect((await user.upload(jpeg('plate L')).expect(201)).body).toMatchObject(
      {
        status: 'failed',
        failure_reason: 'error',
        items: [],
      },
    );
    answer = () => Promise.reject(new RecognizerBusyError());
    expect((await user.upload(jpeg('plate M')).expect(201)).body).toMatchObject(
      { status: 'failed', failure_reason: 'busy' },
    );
  });
});
