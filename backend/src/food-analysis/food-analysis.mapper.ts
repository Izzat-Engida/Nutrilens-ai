import type {
  FoodAnalysisItem,
  NutritionSource,
} from './food-analysis-item.entity.js';
import type {
  FoodAnalysis,
  ScanFailure,
  ScanStatus,
} from './food-analysis.entity.js';
import type { Nutrition } from './food-recognizer.js';

export interface FoodAnalysisItemDto {
  name: string;
  confidence: number | null;
  grams: number;
  nutrition: Nutrition;
  /** `food_table`: from the food table. `ai`: the recogniser's estimate. `barcode`: the product's label. */
  nutrition_source: NutritionSource;
  alternatives: string[];
}

/** A scan as the app reads it (`FoodAnalysis` in app/src/store/types.ts). */
export interface FoodAnalysisDto {
  id: number;
  status: ScanStatus;
  failure_reason: ScanFailure | null;
  has_image: boolean;
  description: string | null;
  /** Set for a scanned packaged product. */
  barcode: string | null;
  items: FoodAnalysisItemDto[];
  /** The whole meal: the items added up; null when there are none. */
  nutrition: Nutrition | null;
  created_at: string;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

const toItemDto = (item: FoodAnalysisItem): FoodAnalysisItemDto => ({
  name: item.name,
  confidence: item.confidence,
  grams: item.grams,
  nutrition: {
    calories: item.calories,
    protein: item.protein,
    carbohydrates: item.carbohydrates,
    fat: item.fat,
  },
  nutrition_source: item.nutritionSource,
  alternatives: JSON.parse(item.alternatives) as string[],
});

export const toFoodAnalysisDto = (analysis: FoodAnalysis): FoodAnalysisDto => {
  const items = [...(analysis.items ?? [])]
    .sort((a, b) => a.position - b.position)
    .map(toItemDto);
  return {
    id: analysis.id,
    status: analysis.status,
    failure_reason: analysis.failureReason,
    has_image: analysis.imagePath !== null,
    description: analysis.description,
    barcode: analysis.barcode,
    items,
    nutrition:
      items.length === 0
        ? null
        : {
            calories: Math.round(
              items.reduce((sum, item) => sum + item.nutrition.calories, 0),
            ),
            protein: round1(
              items.reduce((sum, item) => sum + item.nutrition.protein, 0),
            ),
            carbohydrates: round1(
              items.reduce(
                (sum, item) => sum + item.nutrition.carbohydrates,
                0,
              ),
            ),
            fat: round1(
              items.reduce((sum, item) => sum + item.nutrition.fat, 0),
            ),
          },
    created_at: analysis.createdAt.toISOString(),
  };
};
