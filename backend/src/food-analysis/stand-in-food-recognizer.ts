import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { nutritionForPortion } from '../foods/food.mapper.js';
import { FoodsService } from '../foods/foods.service.js';
import {
  FoodRecognizer,
  type MealInput,
  type RecognizedItem,
} from './food-recognizer.js';

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * NOT real recognition: used in tests and when no Gemini key is set, so the
 * whole scan flow (upload, review, confirm, log) works without a model.
 * Picks one to three Ethiopian dishes from the food table, at their usual
 * serving. Guesses come from the photo's bytes and the description, so the
 * same input gives the same answer (repeatable in tests and demos).
 */
@Injectable()
export class StandInFoodRecognizer extends FoodRecognizer {
  constructor(private readonly foods: FoodsService) {
    super();
  }

  async recognize({
    image,
    description,
  }: MealInput): Promise<RecognizedItem[]> {
    const candidates = await this.foods.ethiopianFoods();
    if (candidates.length === 0) return [];

    const digest = createHash('sha256')
      .update(image?.bytes ?? Buffer.alloc(0))
      .update(description ?? '')
      .digest();
    const count = Math.min(1 + (digest[0] % 3), candidates.length);
    const picks: typeof candidates = [];
    for (let i = 1; picks.length < count && i < 256; i++) {
      const food = candidates[digest[i % digest.length] % candidates.length];
      if (!picks.includes(food)) picks.push(food);
    }

    // Confidence between 0.45 and 0.90, lower for each later item.
    const top = 0.45 + (digest[31] / 255) * 0.45;
    return picks.map((food, index) => ({
      name: food.name,
      confidence: round2(top / (index + 1)),
      grams: food.servingGrams,
      nutrition: nutritionForPortion(food, food.servingGrams),
      alternatives: candidates
        .filter((other) => !picks.includes(other))
        .slice(index, index + 2)
        .map((other) => other.name),
    }));
  }
}
