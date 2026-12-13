import type { DailyTargets } from '../profile/daily-targets.js';

/** One day against the goals (`DailyNutrition` in app/src/store/types.ts). */
export interface DailyNutritionDto {
  date: string;
  calorie_goal: number;
  calories_consumed: number;
  calories_remaining: number;
  protein_goal: number;
  protein_consumed: number;
  protein_remaining: number;
  carbs_goal: number;
  carbs_consumed: number;
  carbs_remaining: number;
  fat_goal: number;
  fat_consumed: number;
  fat_remaining: number;
}

export interface DayTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const EMPTY_TOTALS: DayTotals = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
};

const round1 = (value: number) => Math.round(value * 10) / 10;

/**
 * Same rounding as the app's mock: calories to whole numbers, macros to one
 * decimal; "remaining" is worked out before rounding and is negative when over.
 */
export const toDailyNutrition = (
  date: string,
  goals: DailyTargets,
  totals: DayTotals,
): DailyNutritionDto => ({
  date,
  calorie_goal: goals.calories,
  calories_consumed: Math.round(totals.calories),
  calories_remaining: Math.round(goals.calories - totals.calories),
  protein_goal: goals.protein,
  protein_consumed: round1(totals.protein),
  protein_remaining: round1(goals.protein - totals.protein),
  carbs_goal: goals.carbs,
  carbs_consumed: round1(totals.carbs),
  carbs_remaining: round1(goals.carbs - totals.carbs),
  fat_goal: goals.fat,
  fat_consumed: round1(totals.fat),
  fat_remaining: round1(goals.fat - totals.fat),
});
