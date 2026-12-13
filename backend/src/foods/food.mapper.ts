import type { Food } from './food.entity.js';

export interface FoodDto {
  id: number;
  name: string;
  aliases: string[];
  serving_grams: number;
  ethiopian: boolean;
  per_100g: { calories: number; protein: number; carbs: number; fat: number };
}

export const toFoodDto = (food: Food): FoodDto => ({
  id: food.id,
  name: food.name,
  aliases: JSON.parse(food.aliases) as string[],
  serving_grams: food.servingGrams,
  ethiopian: food.isEthiopian,
  per_100g: {
    calories: food.calories,
    protein: food.protein,
    carbs: food.carbs,
    fat: food.fat,
  },
});

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Nutrition for a portion, rounded like the app: whole calories, macros to 0.1 g. */
export const nutritionForPortion = (food: Food, grams: number) => {
  const factor = Math.max(grams, 0) / 100;
  return {
    calories: Math.round(food.calories * factor),
    protein: round1(food.protein * factor),
    carbohydrates: round1(food.carbs * factor),
    fat: round1(food.fat * factor),
  };
};
