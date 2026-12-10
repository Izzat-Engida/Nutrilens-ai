import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Both fields may be left out, but neither may be null: `@ValidateIf` instead
 * of `@IsOptional()`, which would let `null` through to the database.
 */
export class UpdateAccountDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @Length(1, 100, { message: 'Enter your name (up to 100 characters).' })
  @IsString({ message: 'Enter your name.' })
  full_name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @MaxLength(254, { message: 'That email address is too long.' })
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email?: string;
}
