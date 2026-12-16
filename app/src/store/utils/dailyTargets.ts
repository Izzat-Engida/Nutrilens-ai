/**
 * Daily calorie and macro targets from a profile: Mifflin-St Jeor BMR, an
 * activity multiplier, then a goal adjustment. Used by onboarding (the plan
 * preview); the API has the same formula (backend/src/profile/daily-targets.ts).
 */

export const ACTIVITY_FACTOR: Record<string, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  active: 1.55,
  very_active: 1.725,
};

/** Daily calorie change for each pace. */
export const PACE_KCAL: Record<string, number> = { Easy: 250, Steady: 500, Fast: 750 };

/** Weight change per week for each pace (7,700 kcal per kg, so 500 kcal/day ≈ 0.45 kg/week; rounded for display). */
export const PACE_KG_PER_WEEK: Record<string, number> = { Easy: 0.25, Steady: 0.5, Fast: 0.75 };

export const MIN_DAILY_CALORIES = 1200;

export type TargetInputs = {
  goal?: string | null;
  gender?: string | null;
  age?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  activity_level?: string | null;
  pace?: string | null;
};

export const dailyTargetsFor = (profile?: TargetInputs | null) => {
  if (!profile) return { calories: 2000, protein: 100, carbs: 250, fat: 65 };
  const weight = Number(profile.weight_kg) || 0;
  const sexOffset = profile.gender?.toLowerCase().startsWith('m') ? 5 : -161;
  const bmr = 10 * weight + 6.25 * (Number(profile.height_cm) || 0) - 5 * (Number(profile.age) || 0) + sexOffset;
  const tdee = bmr * (ACTIVITY_FACTOR[profile.activity_level ?? ''] ?? 1.375);
  const delta = PACE_KCAL[profile.pace ?? ''] ?? 500;
  const adjust =
    profile.goal === 'lose_weight' ? -delta : profile.goal === 'gain_weight' ? delta : profile.goal === 'build_muscle' ? 250 : 0;
  const calories = Math.max(MIN_DAILY_CALORIES, Math.round((tdee + adjust) / 10) * 10);
  const protein = Math.round(weight * (profile.goal === 'build_muscle' ? 2 : 1.6));
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat };
};

/** Whole weeks to go from `weightKg` to `targetKg` at `pace`; 0 when already within half a kilo, null without a pace. */
export const weeksToTarget = (weightKg: number, targetKg: number, pace?: string | null) => {
  const perWeek = PACE_KG_PER_WEEK[pace ?? ''];
  if (!perWeek) return null;
  const gap = Math.abs(weightKg - targetKg);
  return gap < 0.5 ? 0 : Math.ceil(gap / perWeek);
};
