import { Transform } from 'class-transformer';
import {
  IsNumber,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** `POST /api/food-analysis/:id/confirm/`: what the plate really was, and how much. */
export class ConfirmFoodAnalysisDto {
  @Length(1, 100, { message: 'Choose the food (up to 100 characters).' })
  @IsString({ message: 'Choose the food.' })
  @Transform(trim)
  @ValidateIf((_, value) => value !== undefined)
  detected_food?: string;

  @Max(5_000, { message: 'Enter a portion up to 5,000 g.' })
  @Min(1, { message: 'Enter a portion of at least 1 g.' })
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Enter the portion in grams.' },
  )
  @ValidateIf((_, value) => value !== undefined)
  estimated_portion_grams?: number;
}
