import type { MealType } from '@/types/scan';

export interface DailyNutrition {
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

export interface MealItem {
  id?: number;
  food_name: string;
  quantity: number | string;
  unit: string;
  calories: number | string;
  protein: number | string;
  carbohydrates: number | string;
  fat: number | string;
}

export interface Meal {
  id: number;
  meal_type: MealType;
  consumed_at: string;
  notes: string;
  items: MealItem[];
  created_at: string;
  updated_at: string;
}

export interface MealWritePayload {
  meal_type: MealType;
  consumed_at?: string;
  notes?: string;
  items: Omit<MealItem, 'id'>[];
}

export interface WeightEntry {
  id: number;
  weight_kg: number | string;
  date: string;
  created_at: string;
}

export interface WeightProgress {
  current_weight: number | string | null;
  starting_weight: number | string | null;
  lowest_weight: number | string | null;
  highest_weight: number | string | null;
  total_change: number | string | null;
  target_weight: number | string | null;
  target_progress_percent: number | string | null;
  entries_count: number;
  history: WeightEntry[];
}

export interface Recommendation {
  id: number;
  type: string;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  is_read: boolean;
  created_at: string;
  expires_at: string | null;
}

export interface ScanNutrition {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
}

/** One food in a scanned meal (`POST /api/food-analysis/analyze/`). */
export interface FoodAnalysisItem {
  name: string;
  /** 0–1 from the recogniser; null for a food the user added. */
  confidence: number | null;
  grams: number;
  nutrition: ScanNutrition;
  /** `food_table`: from the food table. `ai`: the recogniser's estimate. `barcode`: the product's label. */
  nutrition_source: 'food_table' | 'ai' | 'barcode';
  alternatives: string[];
}

export interface FoodAnalysis {
  id: number;
  status: 'completed' | 'failed' | 'confirmed';
  /** Why a failed scan found nothing: no food, the AI is busy, or it broke. */
  failure_reason: 'unrecognized' | 'busy' | 'error' | null;
  has_image: boolean;
  description: string | null;
  /** Set for a scanned packaged product (`POST /api/food-analysis/barcode/`). */
  barcode: string | null;
  items: FoodAnalysisItem[];
  /** The items added up; null when there are none. */
  nutrition: ScanNutrition | null;
  created_at: string;
}

/** Water drunk on one local day (`GET /api/tracking/water/`). */
export interface WaterDay {
  date: string;
  total_ml: number;
  /** About 35 ml per kg of body weight; 2,000 until there's a weight. */
  goal_ml: number;
  /** What one tap adds. */
  glass_ml: number;
}
