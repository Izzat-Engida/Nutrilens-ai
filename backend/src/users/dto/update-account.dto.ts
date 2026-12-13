import { Transform } from 'class-transformer';
import { IsString, Length, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * The name only. The email is the one the person signs in with through Clerk,
 * so it isn't editable here (an `email` field is dropped by the whitelist).
 * May be left out but not null: `@ValidateIf` instead of `@IsOptional()`.
 */
export class UpdateAccountDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @Length(1, 100, { message: 'Enter your name (up to 100 characters).' })
  @IsString({ message: 'Enter your name.' })
  full_name?: string;
}
