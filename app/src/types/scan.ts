/** camera → (describe) → analyzing → check, or notFound when no food was found. */
export type ScanStep = "camera" | "describe" | "analyzing" | "check" | "notFound";

/** Where a food's nutrition comes from: the food table, the AI's estimate, a product's label, or a rough average. */
export type NutritionSource = "table" | "ai" | "label" | "generic";
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type DetectedFood = {
  id: string;
  name: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Classifier confidence 0–1, or null when the user picked the food. */
  confidence: number | null;
  /** Nutrition per 100 g used to recompute values when the portion changes. */
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  source: NutritionSource;
  /** True for a food the user added themselves (not found by the scan). */
  addedByUser: boolean;
  /** Other foods the scan thought this might be. */
  alternatives: string[];
};

export const mealTypes: { label: string; value: MealType }[] = [
  { label: "Breakfast", value: "breakfast" },
  { label: "Lunch", value: "lunch" },
  { label: "Dinner", value: "dinner" },
  { label: "Snack", value: "snack" },
];

export const mealTypeForNow = (date: Date = new Date()): MealType => {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 22) return "dinner";
  return "snack";
};

/** A message shown on the scan screen itself (never a popup), with an optional follow-up. */
export type ScanNotice = { message: string; actionLabel?: string; onAction?: () => void };
