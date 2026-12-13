import { apiSlice } from '../api/apiSlice';
import type { FoodEntry } from '../utils/foodNutrition';

/** A food as the API sends it (`GET /api/foods/`). */
export interface ServerFood {
  id: number;
  name: string;
  aliases: string[];
  serving_grams: number;
  ethiopian: boolean;
  per_100g: { calories: number; protein: number; carbs: number; fat: number };
}

/** The server's food in the shape the app's nutrition helpers use. */
export const toFoodEntry = (food: ServerFood): FoodEntry => ({
  name: food.name,
  servingGrams: food.serving_grams,
  calories: food.per_100g.calories,
  protein: food.per_100g.protein,
  carbs: food.per_100g.carbs,
  fat: food.per_100g.fat,
  ethiopian: food.ethiopian,
  aliases: food.aliases,
});

export const foodsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    /** Search by name or alias; an empty query lists Ethiopian staples first. */
    searchFoods: builder.query<ServerFood[], { q: string; limit?: number }>({
      query: ({ q, limit = 30 }) => ({ url: '/api/foods/', params: { q, limit } }),
      keepUnusedDataFor: 300,
    }),
  }),
});

export const { useSearchFoodsQuery } = foodsApi;
