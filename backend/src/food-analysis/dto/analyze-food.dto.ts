import { Transform } from 'class-transformer';
import {
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trimOrDrop = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

/**
 * `POST /api/food-analysis/analyze/`: multipart with an optional `image` file
 * and an optional `description` field (or JSON with just a description).
 * At least one of the two is required; the service checks that.
 */
export class AnalyzeFoodDto {
  @MaxLength(500, { message: 'Keep the description under 500 characters.' })
  @IsString({ message: 'Describe your meal in words.' })
  @Transform(trimOrDrop)
  @ValidateIf((_, value) => value !== undefined)
  description?: string;
}

/** `POST /api/food-analysis/:id/reanalyze/`: try again with a hint. */
export class ReanalyzeFoodDto {
  @Length(1, 500, {
    message: 'Tell us about the meal (up to 500 characters).',
  })
  @IsString({ message: 'Tell us about the meal.' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description: string;
}

/** `POST /api/food-analysis/barcode/`: a packaged product's barcode. */
export class ScanBarcodeDto {
  @Matches(/^(\d{8}|\d{12,14})$/, {
    message: 'That barcode can’t be read. Try again, or describe the food.',
  })
  @IsString({ message: 'Scan a barcode.' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\s+/g, '') : value,
  )
  barcode: string;
}
