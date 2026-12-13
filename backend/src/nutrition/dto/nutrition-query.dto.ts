import { ValidateIf } from 'class-validator';
import { IsLocalDay } from '../../common/validators/is-local-day.validator.js';

const DAY_MESSAGE = { message: 'Use a date like 2026-12-10.' };

/** `?date=` (a local day; today if left out). */
export class DailyNutritionQueryDto {
  @IsLocalDay(DAY_MESSAGE)
  @ValidateIf((_, value) => value !== undefined)
  date?: string;
}

/** `?from=&to=` (local days; the last 7 days if left out). */
export class NutritionHistoryQueryDto {
  @IsLocalDay(DAY_MESSAGE)
  @ValidateIf((_, value) => value !== undefined)
  from?: string;

  @IsLocalDay(DAY_MESSAGE)
  @ValidateIf((_, value) => value !== undefined)
  to?: string;
}
