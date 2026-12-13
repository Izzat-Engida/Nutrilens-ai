import type { DailyNutritionDto } from '../nutrition/daily-nutrition.js';

/** Everything the tips are based on, gathered by RecommendationsService. */
export interface TipSnapshot {
  /** Today's totals against the goals. */
  today: DailyNutritionDto;
  mealsToday: number;
  /** Last 30 days: calories per meal type, and on how many days anything was logged. */
  recent: { caloriesByMealType: Record<string, number>; loggedDays: number };
  /** Weigh-ins in the last 30 days, oldest first. */
  weighIns: { date: string; weightKg: number }[];
  goal: string | null;
  targetWeightKg: number | null;
  /** The foods logged most often in the last 30 days, most frequent first. */
  recentFoods: string[];
}

export interface TipDraft {
  type: string;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
}

/**
 * Turns a snapshot into tips. Injected by this abstract class so a model-based
 * engine can replace the rules later without changing the API.
 */
export abstract class RecommendationEngine {
  abstract generate(snapshot: TipSnapshot): TipDraft[] | Promise<TipDraft[]>;
}
