import type { MealType } from '@/types/scan';
import { isoDate } from './dates';

/** When a meal on an earlier day gets no time of its own, use a typical hour for its type. */
export const TYPICAL_HOUR: Record<MealType, number> = { breakfast: 8, lunch: 13, snack: 16, dinner: 19 };

/**
 * `consumed_at` for a meal logged on `day` (YYYY-MM-DD). Today's meals return
 * undefined so the server stamps them "now"; earlier days get the typical hour
 * for the meal type, in local time.
 */
export const consumedAtFor = (day: string, mealType: MealType, today: string = isoDate()) =>
  day === today ? undefined : new Date(`${day}T${String(TYPICAL_HOUR[mealType]).padStart(2, '0')}:00:00`).toISOString();
