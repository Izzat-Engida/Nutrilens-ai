import type { CreateProfileDto, UpdateProfileDto } from './dto/profile.dto.js';
import type { Profile } from './profile.entity.js';

/** The profile as the app reads it (`ProfileData` in app/src/store/onboarding/profileApi.ts). */
export interface ProfileDto {
  goal: string;
  gender: string;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: string;
  target_weight_kg: number;
  pace: string;
  unit_system: 'metric' | 'imperial';
  /** The user's own daily water goal in ml; null = automatic (from weight). */
  water_goal_ml: number | null;
}

export const toProfileDto = (profile: Profile): ProfileDto => ({
  goal: profile.goal,
  gender: profile.gender,
  age: profile.age,
  height_cm: profile.heightCm,
  weight_kg: profile.weightKg,
  activity_level: profile.activityLevel,
  target_weight_kg: profile.targetWeightKg,
  pace: profile.pace,
  unit_system: profile.unitSystem as ProfileDto['unit_system'],
  water_goal_ml: profile.waterGoalMl ?? null,
});

/** snake_case request fields → entity columns, keeping only the fields that were sent. */
export const toProfileColumns = (
  body: CreateProfileDto | UpdateProfileDto,
): Partial<Profile> => {
  const columns: Partial<Profile> = {
    goal: body.goal,
    gender: body.gender,
    age: body.age,
    heightCm: body.height_cm,
    weightKg: body.weight_kg,
    activityLevel: body.activity_level,
    targetWeightKg: body.target_weight_kg,
    pace: body.pace,
    unitSystem: body.unit_system,
    // Only on update; null is kept (it means "automatic"), undefined is dropped below.
    waterGoalMl: 'water_goal_ml' in body ? body.water_goal_ml : undefined,
  };
  return Object.fromEntries(
    Object.entries(columns).filter(([, value]) => value !== undefined),
  ) as Partial<Profile>;
};
