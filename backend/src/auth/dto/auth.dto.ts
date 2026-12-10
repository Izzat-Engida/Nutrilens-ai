import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';
import { MatchesProperty } from '../../common/validators/matches-property.validator.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Messages are shown to the user as they are (app/src/store/utils/errors.ts), and
// the app shows the first: class-validator lists the rule nearest the property first.
const PASSWORD_RULE = 'Use at least 8 characters for your password.';

export class RegisterDto {
  @Transform(trim)
  @Length(1, 100, { message: 'Enter your name (up to 100 characters).' })
  @IsString({ message: 'Enter your name.' })
  full_name: string;

  @Transform(trim)
  @MaxLength(254, { message: 'That email address is too long.' })
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email: string;

  @MaxLength(128, { message: 'Use at most 128 characters for your password.' })
  @MinLength(8, { message: PASSWORD_RULE })
  @IsString({ message: PASSWORD_RULE })
  password: string;
}

/** No format rules at sign-in: passwords set under older rules must still work. */
export class LoginDto {
  @MaxLength(254, { message: 'Invalid email or password.' })
  @IsString({ message: 'Enter your email.' })
  email: string;

  @MaxLength(4096, { message: 'Invalid email or password.' })
  @IsString({ message: 'Enter your password.' })
  password: string;
}

/** Body of `token/refresh/` and `logout/`. */
export class RefreshTokenDto {
  @MaxLength(512, { message: 'Sign in again.' })
  @IsString({ message: 'Sign in again.' })
  refresh: string;
}

export class RequestPasswordResetDto {
  @Transform(trim)
  @MaxLength(254, { message: 'That email address is too long.' })
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email: string;
}

export class ConfirmPasswordResetDto {
  @MaxLength(512, { message: 'This reset link is invalid. Ask for a new one.' })
  @IsString({ message: 'This reset link is invalid. Ask for a new one.' })
  token: string;

  @MaxLength(128, { message: 'Use at most 128 characters for your password.' })
  @MinLength(8, { message: PASSWORD_RULE })
  @IsString({ message: PASSWORD_RULE })
  password: string;

  @MatchesProperty('password', { message: "The two passwords don't match." })
  password_confirmation: string;
}
