import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { FoodsService } from '../foods/foods.service.js';
import { FoodRecognizer, type RecognizedFood } from './food-recognizer.js';

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * NOT real recognition. Until a model exists, this guesses four Ethiopian
 * dishes from the food table, like the app's mock did, so the whole scan flow
 * (upload, review, confirm, log) works end to end. The user always reviews
 * and corrects the result before saving, and the app labels it an estimate.
 *
 * Guesses are derived from the photo's bytes, so the same photo gives the
 * same answer (repeatable in tests and demos).
 */
@Injectable()
export class StandInFoodRecognizer extends FoodRecognizer {
  constructor(private readonly foods: FoodsService) {
    super();
  }

  async recognize(image: Buffer): Promise<RecognizedFood[]> {
    const candidates = await this.foods.ethiopianFoods();
    if (candidates.length === 0) return [];

    const digest = createHash('sha256').update(image).digest();
    const picks: string[] = [];
    for (let i = 0; picks.length < Math.min(4, candidates.length); i++) {
      const name =
        candidates[digest[i % digest.length] % candidates.length].name;
      if (!picks.includes(name)) picks.push(name);
      if (i > 256) break;
    }

    // Top guess between 0.45 and 0.90, the rest share what's left (as the mock did).
    const top = 0.45 + (digest[31] / 255) * 0.45;
    return picks.map((label, index) => ({
      label,
      confidence: round2(index === 0 ? top : (1 - top) / (index + 1)),
    }));
  }
}
