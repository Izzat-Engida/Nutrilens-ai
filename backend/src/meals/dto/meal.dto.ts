import { PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsNumber,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsLocalDay } from '../../common/validators/is-local-day.validator.js';

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const finite = { allowNaN: false, allowInfinity: false };
// The rule nearest the property is reported first, and the app shows the first.

/** One food with the nutrition for the portion eaten. */
export class MealItemDto {
  @Length(1, 100, { message: 'Give each food a name (up to 100 characters).' })
  @IsString({ message: 'Give each food a name.' })
  @Transform(trim)
  food_name: string;

  @Max(10_000, { message: 'Enter an amount up to 10,000.' })
  @Min(0.01, { message: 'Enter an amount greater than 0.' })
  @IsNumber(finite, { message: 'Enter an amount.' })
  quantity: number;

  @Length(1, 20, { message: 'Choose a unit.' })
  @IsString({ message: 'Choose a unit.' })
  @Transform(trim)
  unit: string;

  @Max(10_000, { message: 'Enter calories up to 10,000.' })
  @Min(0, { message: 'Calories can’t be negative.' })
  @IsNumber(finite, { message: 'Enter calories.' })
  calories: number;

  @Max(1_000, { message: 'Enter protein up to 1,000 g.' })
  @Min(0, { message: 'Protein can’t be negative.' })
  @IsNumber(finite, { message: 'Enter protein in grams.' })
  protein: number;

  @Max(1_000, { message: 'Enter carbs up to 1,000 g.' })
  @Min(0, { message: 'Carbs can’t be negative.' })
  @IsNumber(finite, { message: 'Enter carbs in grams.' })
  carbohydrates: number;

  @Max(1_000, { message: 'Enter fat up to 1,000 g.' })
  @Min(0, { message: 'Fat can’t be negative.' })
  @IsNumber(finite, { message: 'Enter fat in grams.' })
  fat: number;
}

/** `POST /api/meals/` (app: `MealWritePayload`). */
export class CreateMealDto {
  @IsIn(MEAL_TYPES, { message: 'Choose breakfast, lunch, dinner or snack.' })
  meal_type: string;

  /** When it was eaten; now if left out. */
  @IsISO8601({ strict: true }, { message: 'Choose when you ate this.' })
  @ValidateIf((_, value) => value !== undefined)
  consumed_at?: string;

  @MaxLength(500, { message: 'Keep notes under 500 characters.' })
  @IsString({ message: 'Notes must be text.' })
  @ValidateIf((_, value) => value !== undefined)
  notes?: string;

  @ValidateNested({ each: true })
  @Type(() => MealItemDto)
  @ArrayMaxSize(50, { message: 'A meal can have up to 50 foods.' })
  @ArrayMinSize(1, { message: 'Add at least one food.' })
  @IsArray({ message: 'Add at least one food.' })
  items: MealItemDto[];
}

/** `PUT /api/meals/:id/`: any subset; `items`, when sent, replaces the whole list. */
export class UpdateMealDto extends PartialType(CreateMealDto, {
  skipNullProperties: false,
}) {}

/** `GET /api/meals/?date=` or `?from=&to=` (local days). */
export class MealsQueryDto {
  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  date?: string;

  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  from?: string;

  @IsLocalDay({ message: 'Use a date like 2026-12-10.' })
  @ValidateIf((_, value) => value !== undefined)
  to?: string;
}
