import type { Food } from '../foods/food.entity.js';
import type { FoodsService } from '../foods/foods.service.js';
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
      Promise.resolve(names.map((name) => ({ name }) as Food)),
  } as unknown as FoodsService;
  const recognizer = new StandInFoodRecognizer(foods);

  it('gives four different Ethiopian dishes, best first', async () => {
    const guesses = await recognizer.recognize(
      Buffer.concat([JPEG, Buffer.from('plate 1')]),
    );
    expect(guesses).toHaveLength(4);
    expect(new Set(guesses.map((g) => g.label)).size).toBe(4);
    guesses.forEach((g) => expect(names).toContain(g.label));
    expect(guesses[0].confidence).toBeGreaterThanOrEqual(0.45);
    expect(guesses[0].confidence).toBeLessThanOrEqual(0.9);
    expect(guesses[1].confidence).toBeLessThan(guesses[0].confidence);
  });

  it('answers the same photo the same way', async () => {
    const photo = Buffer.concat([JPEG, Buffer.from('plate 2')]);
    expect(await recognizer.recognize(photo)).toEqual(
      await recognizer.recognize(photo),
    );
  });
});
