import { IsNumber, Max, Min, ValidateIf } from 'class-validator';
import { IsLocalDay } from '../../common/validators/is-local-day.validator.js';

const finite = { allowNaN: false, allowInfinity: false };
// The rule nearest the property is reported first, and the app shows the first.

/** `POST /api/tracking/weight/`. `date` is a local day; today if left out. */
export class CreateWeightEntryDto {
  @Max(400, { message: 'Enter a weight between 20 and 400 kg.' })
  @Min(20, { message: 'Enter a weight between 20 and 400 kg.' })
  @IsNumber(finite, { message: 'Enter your weight.' })
  weight_kg: number;

  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  date?: string;
}

/** `PATCH /api/tracking/weight/:id/`: either field; neither may be null. */
export class UpdateWeightEntryDto {
  @Max(400, { message: 'Enter a weight between 20 and 400 kg.' })
  @Min(20, { message: 'Enter a weight between 20 and 400 kg.' })
  @IsNumber(finite, { message: 'Enter your weight.' })
  @ValidateIf((_, value) => value !== undefined)
  weight_kg?: number;

  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  date?: string;
}
