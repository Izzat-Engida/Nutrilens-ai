import { PartialType } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, Max, Min, ValidateIf } from 'class-validator';

export const GOALS = [
  'lose_weight',
  'maintain_weight',
  'gain_weight',
  'build_muscle',
] as const;
export const GENDERS = ['Female', 'Male', 'Other'] as const;
export const ACTIVITY_LEVELS = [
  'sedentary',
  'lightly_active',
  'active',
  'very_active',
] as const;
export const PACES = ['Easy', 'Steady', 'Fast'] as const;
export const UNIT_SYSTEMS = ['metric', 'imperial'] as const;

// Ranges match the app's pickers and checks (onboarding rulers, Profile → Goals).
// The rule nearest the property is reported first, and the app shows the first.
const finite = { allowNaN: false, allowInfinity: false };

/** `POST /api/accounts/profile/`: every onboarding answer. Weights in kg, height in cm. */
export class CreateProfileDto {
  @IsIn(GOALS, { message: 'Choose a goal.' })
  goal: string;

  @IsIn(GENDERS, { message: 'Choose your sex.' })
  gender: string;

  @Max(100, { message: 'Enter an age between 13 and 100.' })
  @Min(13, { message: 'Enter an age between 13 and 100.' })
  @IsInt({ message: 'Enter your age in whole years.' })
  age: number;

  @Max(250, { message: 'Enter a height between 100 and 250 cm.' })
  @Min(100, { message: 'Enter a height between 100 and 250 cm.' })
  @IsNumber(finite, { message: 'Enter your height.' })
  height_cm: number;

  @Max(400, { message: 'Enter a weight between 20 and 400 kg.' })
  @Min(20, { message: 'Enter a weight between 20 and 400 kg.' })
  @IsNumber(finite, { message: 'Enter your weight.' })
  weight_kg: number;

  @IsIn(ACTIVITY_LEVELS, { message: 'Choose your activity level.' })
  activity_level: string;

  @Max(400, { message: 'Enter a target between 20 and 400 kg.' })
  @Min(20, { message: 'Enter a target between 20 and 400 kg.' })
  @IsNumber(finite, { message: 'Enter your target weight.' })
  target_weight_kg: number;

  @IsIn(PACES, { message: 'Choose a pace.' })
  pace: string;

  @IsIn(UNIT_SYSTEMS, { message: 'Choose kg or lb.' })
  unit_system: string;
}

/**
 * `PUT /api/accounts/profile/`: any subset. A field may be left out but not
 * set to null (`skipNullProperties: false` keeps the rules for null).
 */
export class UpdateProfileDto extends PartialType(CreateProfileDto, {
  skipNullProperties: false,
}) {
  /** Daily water goal in ml; null goes back to the automatic goal (from weight). */
  @Max(6_000, { message: 'Choose a water goal up to 6 L.' })
  @Min(500, { message: 'Choose a water goal of at least 500 ml.' })
  @IsInt({ message: 'Choose a water goal in whole millilitres.' })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  water_goal_ml?: number | null;
}
