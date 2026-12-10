import { Type } from 'class-transformer';
import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

/** `GET /api/foods/?q=&limit=`. */
export class SearchFoodsDto {
  @MaxLength(100, { message: 'Search for up to 100 characters.' })
  @IsString({ message: 'Type a food to search for.' })
  @ValidateIf((_, value) => value !== undefined)
  q?: string;

  @Max(50, { message: 'Ask for up to 50 foods.' })
  @Min(1, { message: 'Ask for at least 1 food.' })
  @IsInt({ message: 'Ask for a whole number of foods.' })
  @Type(() => Number)
  @ValidateIf((_, value) => value !== undefined)
  limit?: number;
}
