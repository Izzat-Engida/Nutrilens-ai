import type { MealItem } from '../types';
import { toNumber } from './nutritionEstimate';

/** A meal item plus its nutrition for one unit (1 g, 1 serving…), so portions can change without rounding drift. */
export type EditableItem = Omit<MealItem, 'id'> & {
  key: string;
  perUnit: { calories: number; protein: number; carbs: number; fat: number };
};

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Grams move in 25 g steps; servings, pieces and cups in halves. */
export const portionStep = (unit: string) => (unit.trim() === 'g' ? 25 : 0.5);
export const minPortion = (unit: string) => (unit.trim() === 'g' ? 10 : 0.5);

/** Wraps a saved item for editing. A zero quantity is treated as 1 so the item can still be scaled. */
export const toEditable = (item: Omit<MealItem, 'id'> & { id?: number }, key: string): EditableItem => {
  const quantity = toNumber(item.quantity) || 1;
  return {
    key,
    food_name: item.food_name,
    quantity,
    unit: item.unit,
    calories: toNumber(item.calories),
    protein: toNumber(item.protein),
    carbohydrates: toNumber(item.carbohydrates),
    fat: toNumber(item.fat),
    perUnit: {
      calories: toNumber(item.calories) / quantity,
      protein: toNumber(item.protein) / quantity,
      carbs: toNumber(item.carbohydrates) / quantity,
      fat: toNumber(item.fat) / quantity,
    },
  };
};

/** The same item at a new quantity (clamped to the unit's minimum), with nutrition rescaled from its per-unit values. */
export const withQuantity = (item: EditableItem, quantity: number): EditableItem => {
  const next = Math.max(minPortion(item.unit), round1(quantity));
  return {
    ...item,
    quantity: next,
    calories: Math.round(item.perUnit.calories * next),
    protein: round1(item.perUnit.protein * next),
    carbohydrates: round1(item.perUnit.carbs * next),
    fat: round1(item.perUnit.fat * next),
  };
};

/** Back to the API shape (drops the editing fields). */
export const toPayloadItem = ({ key: _key, perUnit: _perUnit, ...item }: EditableItem): Omit<MealItem, 'id'> => item;
