import type { FoodAnalysis } from './food-analysis.entity.js';

/** A scan as the app reads it (`FoodAnalysis` in app/src/store/types.ts). */
export interface FoodAnalysisDto {
  id: number;
  status: string;
  predictions: { label: string; confidence: number }[];
  detected_food: string;
  confidence: number | null;
  estimated_portion_grams: number | null;
  nutrition: {
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
  } | null;
  created_at: string;
}

export const toFoodAnalysisDto = (analysis: FoodAnalysis): FoodAnalysisDto => ({
  id: analysis.id,
  status: analysis.status,
  predictions: [...(analysis.predictions ?? [])]
    .sort((a, b) => a.rank - b.rank)
    .map((p) => ({ label: p.label, confidence: p.confidence })),
  detected_food: analysis.detectedFood,
  confidence: analysis.confidence,
  estimated_portion_grams: analysis.estimatedPortionGrams,
  nutrition:
    analysis.calories === null
      ? null
      : {
          calories: analysis.calories,
          protein: analysis.protein ?? 0,
          carbohydrates: analysis.carbohydrates ?? 0,
          fat: analysis.fat ?? 0,
        },
  created_at: analysis.createdAt.toISOString(),
});
