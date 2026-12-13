import { findFood, humanizeFoodLabel, nutritionForPortion, searchFoods } from '../foodNutrition';
import { consumedAtFor } from '../mealTime';
import { toNumber } from '../nutritionEstimate';

describe('nutritionForPortion', () => {
  it('scales per-100 g values to the portion', () => {
    expect(nutritionForPortion({ calories: 150, protein: 7, carbs: 15, fat: 7 }, 150)).toEqual({ calories: 225, protein: 10.5, carbs: 22.5, fat: 10.5 });
  });

  it('treats negative grams as nothing', () => {
    expect(nutritionForPortion({ calories: 150, protein: 7, carbs: 15, fat: 7 }, -20)).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  });
});

describe('food lookup', () => {
  it('finds foods by name or alias, ignoring case and separators', () => {
    expect(findFood('Injera')?.name).toBe('Injera');
    expect(findFood('shiro')?.name).toBe('Shiro wot');
    expect(findFood('SHIRO_WOT')?.name).toBe('Shiro wot');
    expect(findFood('not a food')).toBeUndefined();
  });

  it('lists Ethiopian foods first in search', () => {
    const results = searchFoods('', 5);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((food) => food.ethiopian)).toBe(true);
  });

  it('turns classifier labels into readable names', () => {
    expect(humanizeFoodLabel('doro_wot')).toBe('Doro wot');
    expect(humanizeFoodLabel('  ')).toBe('Unknown food');
  });
});

describe('toNumber', () => {
  it('parses API numbers and falls back to 0', () => {
    expect(toNumber('12.5')).toBe(12.5);
    expect(toNumber(3)).toBe(3);
    expect(toNumber(null)).toBe(0);
    expect(toNumber('abc')).toBe(0);
  });
});

describe('consumedAtFor', () => {
  it('lets the server stamp today’s meals', () => {
    expect(consumedAtFor('2026-12-10', 'lunch', '2026-12-10')).toBeUndefined();
  });

  it('uses the typical local hour for the meal type on earlier days', () => {
    const at = new Date(consumedAtFor('2026-12-08', 'dinner', '2026-12-10') as string);
    expect(at.getFullYear()).toBe(2026);
    expect(at.getMonth()).toBe(11);
    expect(at.getDate()).toBe(8);
    expect(at.getHours()).toBe(19);
  });
});
