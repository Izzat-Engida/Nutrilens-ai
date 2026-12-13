import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const finite = { allowNaN: false, allowInfinity: false };

/** One food the user kept, swapped in or added, and how much of it. */
export class ConfirmItemDto {
  @Length(1, 100, { message: 'Give each food a name (up to 100 characters).' })
  @IsString({ message: 'Give each food a name.' })
  @Transform(trim)
  name: string;

  @Max(5_000, { message: 'Enter a portion up to 5,000 g.' })
  @Min(1, { message: 'Enter a portion of at least 1 g.' })
  @IsNumber(finite, { message: 'Enter the portion in grams.' })
  grams: number;
}

/**
 * `POST /api/food-analysis/:id/confirm/`: the foods on the plate, as the user
 * checked them. With no `items`, the recognised foods are confirmed as they
 * are.
 */
export class ConfirmFoodAnalysisDto {
  @ValidateNested({ each: true })
  @Type(() => ConfirmItemDto)
  @ArrayMaxSize(50, { message: 'A meal can have up to 50 foods.' })
  @ArrayMinSize(1, { message: 'Add at least one food.' })
  @IsArray({ message: 'Add at least one food.' })
  @ValidateIf((_, value) => value !== undefined)
  items?: ConfirmItemDto[];
}
