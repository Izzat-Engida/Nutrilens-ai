import { ApiError } from '@google/genai';
import type { Food } from '../foods/food.entity.js';
import type { FoodsService } from '../foods/foods.service.js';
import { RecognizerBusyError } from './food-recognizer.js';
import { GeminiFoodRecognizer } from './gemini-food-recognizer.js';
import { detectImageType } from './image-type.js';
import { StandInFoodRecognizer } from './stand-in-food-recognizer.js';

const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46,
]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBPVP8 '),
]);
const photo = (marker: string) => ({
  image: {
    bytes: Buffer.concat([JPEG, Buffer.from(marker)]),
    mimeType: 'image/jpeg',
  },
  description: null,
});

describe('detectImageType', () => {
  it('reads the type from the bytes', () => {
    expect(detectImageType(JPEG)).toBe('jpg');
    expect(detectImageType(PNG)).toBe('png');
    expect(detectImageType(WEBP)).toBe('webp');
  });

  it('refuses anything else, whatever it claims to be', () => {
    expect(detectImageType(Buffer.from('%PDF-1.7'))).toBeNull();
    expect(
      detectImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')),
    ).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe('StandInFoodRecognizer', () => {
  const names = [
    'Injera',
    'Shiro wot',
    'Misir wot',
    'Tibs',
    'Kitfo',
    'Doro wot',
  ];
  const foods = {
    ethiopianFoods: () =>
      Promise.resolve(
        names.map(
          (name) =>
            ({
              name,
              servingGrams: 100,
              calories: 150,
              protein: 7,
              carbs: 15,
              fat: 7,
            }) as Food,
        ),
      ),
  } as unknown as FoodsService;
  const recognizer = new StandInFoodRecognizer(foods);

  it('gives one to three different dishes from the table, with nutrition', async () => {
    const items = await recognizer.recognize(photo('plate 1'));
    expect(items.length).toBeGreaterThanOrEqual(1);
    expect(items.length).toBeLessThanOrEqual(3);
    expect(new Set(items.map((item) => item.name)).size).toBe(items.length);
    for (const item of items) {
      expect(names).toContain(item.name);
      expect(item.grams).toBe(100);
      expect(item.nutrition).toEqual({
        calories: 150,
        protein: 7,
        carbohydrates: 15,
        fat: 7,
      });
    }
    expect(items[0].confidence).toBeGreaterThanOrEqual(0.45);
    expect(items[0].confidence).toBeLessThanOrEqual(0.9);
  });

  it('answers the same input the same way, and works from text alone', async () => {
    expect(await recognizer.recognize(photo('plate 2'))).toEqual(
      await recognizer.recognize(photo('plate 2')),
    );
    const fromText = await recognizer.recognize({
      image: null,
      description: 'two eggs and toast',
    });
    expect(fromText.length).toBeGreaterThan(0);
  });
});

describe('GeminiFoodRecognizer', () => {
  const foods = { names: () => Promise.resolve(['Injera', 'Shiro wot']) };
  const answering = (answer: unknown) => {
    const generateContent = vi.fn().mockResolvedValue({
      text: typeof answer === 'string' ? answer : JSON.stringify(answer),
    });
    const recognizer = new GeminiFoodRecognizer(
      { models: { generateContent } } as never,
      'gemini-test',
      foods,
    );
    return { recognizer, generateContent };
  };
  const item = {
    name: ' Lentil soup ',
    grams: 300.4,
    calories: 245.6,
    protein: 14.04,
    carbohydrates: 35.96,
    fat: 5.55,
    confidence: 0.876,
    alternatives: ['Misir wot', 'lentil soup', ' '],
  };

  it('sends the photo, the description and the table’s names, asking for JSON', async () => {
    const { recognizer, generateContent } = answering({ items: [] });
    await recognizer.recognize({
      image: { bytes: JPEG, mimeType: 'image/jpeg' },
      description: 'one bowl',
    });
    const request = generateContent.mock.calls[0][0];
    expect(request.model).toBe('gemini-test');
    expect(request.config.responseMimeType).toBe('application/json');
    expect(request.config.responseJsonSchema).toBeDefined();
    const [image, text] = request.contents[0].parts;
    expect(image.inlineData).toEqual({
      mimeType: 'image/jpeg',
      data: JPEG.toString('base64'),
    });
    expect(text.text).toContain('Known foods: Injera; Shiro wot');
    expect(text.text).toContain('one bowl');
  });

  it('works from a description alone', async () => {
    const { recognizer, generateContent } = answering({ items: [] });
    await recognizer.recognize({ image: null, description: '2 eggs' });
    const { parts } = generateContent.mock.calls[0][0].contents[0];
    expect(parts).toHaveLength(1);
    expect(parts[0].text).toContain('There is no photo');
  });

  it('tidies the answer: trimmed names, rounded numbers, no repeated alternatives', async () => {
    const { recognizer } = answering({ items: [item] });
    expect(await recognizer.recognize(photo('x'))).toEqual([
      {
        name: 'Lentil soup',
        grams: 300,
        confidence: 0.88,
        nutrition: {
          calories: 246,
          protein: 14,
          carbohydrates: 36,
          fat: 5.6,
        },
        alternatives: ['Misir wot'],
      },
    ]);
  });

  it('keeps out-of-range numbers in range', async () => {
    const { recognizer } = answering({
      items: [{ ...item, grams: 90_000, calories: -5, confidence: 3 }],
    });
    const [result] = await recognizer.recognize(photo('x'));
    expect(result.grams).toBe(5000);
    expect(result.nutrition.calories).toBe(0);
    expect(result.confidence).toBe(1);
  });

  it('refuses an answer that isn’t the requested shape', async () => {
    await expect(
      answering('not json').recognizer.recognize(photo('x')),
    ).rejects.toThrow();
    await expect(
      answering({ items: [{ name: '' }] }).recognizer.recognize(photo('x')),
    ).rejects.toThrow();
  });

  it('reports a rate limit as busy, and other errors as they are', async () => {
    const failing = (error: Error) =>
      new GeminiFoodRecognizer(
        {
          models: { generateContent: vi.fn().mockRejectedValue(error) },
        } as never,
        'gemini-test',
        foods,
      ).recognize(photo('x'));
    for (const status of [429, 503, 504]) {
      await expect(
        failing(new ApiError({ message: 'busy', status })),
      ).rejects.toBeInstanceOf(RecognizerBusyError);
    }
    const broken = new ApiError({ message: 'bad key', status: 400 });
    await expect(failing(broken)).rejects.toBe(broken);
  });
});
