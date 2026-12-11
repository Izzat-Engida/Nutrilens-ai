/** What one tap adds, and the automatic goal (the same rule as the API's). */
export const GLASS_ML = 250;

/** About 35 ml per kg, in whole glasses, between 1.5 and 4 L; 2 L without a weight. */
export const autoWaterGoal = (weightKg: number | null | undefined) => {
  if (!weightKg || weightKg <= 0) return 2000;
  return Math.min(4000, Math.max(1500, Math.round((weightKg * 35) / GLASS_ML) * GLASS_ML));
};

/** 750 → "750 ml", 1250 → "1.25 L", 2000 → "2 L". */
export const formatWater = (ml: number) => (ml < 1000 ? `${ml} ml` : `${Number((ml / 1000).toFixed(2))} L`);
