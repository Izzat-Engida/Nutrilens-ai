import { IsInt, Max, Min, NotEquals, ValidateIf } from 'class-validator';
import { IsLocalDay } from '../../common/validators/is-local-day.validator.js';

/** `POST /api/tracking/water/`: add (or, negative, take back) water for today. */
export class AddWaterDto {
  @NotEquals(0, { message: 'Enter an amount of water.' })
  @Max(2_000, { message: 'Add up to 2,000 ml at a time.' })
  @Min(-2_000, { message: 'Remove up to 2,000 ml at a time.' })
  @IsInt({ message: 'Enter the amount in whole millilitres.' })
  amount_ml: number;
}

/** `GET /api/tracking/water/history/?from=&to=`: a range of days (last 7 by default). */
export class WaterHistoryQueryDto {
  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  from?: string;

  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  to?: string;
}

/** `GET /api/tracking/water/?date=`: one day's water (today when left out). */
export class WaterQueryDto {
  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  date?: string;
}
