import type { MealItemDto } from './dto/meal.dto.js';
import type { MealItem } from './meal-item.entity.js';
import type { Meal } from './meal.entity.js';

/** A meal as the app reads it (`Meal` in app/src/store/types.ts). */
export interface MealResponseDto {
  id: number;
  meal_type: string;
  consumed_at: string;
  notes: string;
  items: {
    id: number;
    food_name: string;
    quantity: number;
    unit: string;
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
  }[];
  created_at: string;
  updated_at: string;
}

export const toMealResponse = (meal: Meal): MealResponseDto => ({
  id: meal.id,
  meal_type: meal.mealType,
  consumed_at: meal.consumedAt.toISOString(),
  notes: meal.notes,
  items: [...(meal.items ?? [])]
    .sort((a, b) => a.id - b.id)
    .map((item) => ({
      id: item.id,
      food_name: item.foodName,
      quantity: item.quantity,
      unit: item.unit,
      calories: item.calories,
      protein: item.protein,
      carbohydrates: item.carbohydrates,
      fat: item.fat,
    })),
  created_at: meal.createdAt.toISOString(),
  updated_at: meal.updatedAt.toISOString(),
});

/** Request item → row for `mealId`. */
export const toItemRow = (
  mealId: number,
  item: MealItemDto,
): Partial<MealItem> => ({
  mealId,
  foodName: item.food_name,
  quantity: item.quantity,
  unit: item.unit,
  calories: item.calories,
  protein: item.protein,
  carbohydrates: item.carbohydrates,
  fat: item.fat,
});
