import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  PasswordHasher,
  PasswordResetService,
  TokenService,
} from '@nestjs/authentication';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { toPublicUser } from '../users/user.mapper.js';
import { UsersService } from '../users/users.service.js';
import type {
  ConfirmPasswordResetDto,
  LoginDto,
  RegisterDto,
} from './dto/auth.dto.js';

/** Sign-up, sign-in, tokens and password reset. Response shapes match the app's authApi.ts. */
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly passwordResets: PasswordResetService,
  ) {}

  async register(body: RegisterDto, timeZone: string | null) {
    const user = await this.users.create({
      email: body.email,
      passwordHash: await this.hasher.hash(body.password),
      fullName: body.full_name,
      timeZone,
    });
    return { message: 'Account created', user: toPublicUser(user) };
  }

  async login(body: LoginDto, timeZone: string | null) {
    const found = await this.users.findCredentials(body.email);

    const valid = await this.hasher.verify(body.password, found?.passwordHash);
    if (!valid || !found) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const { user, passwordHash } = found;
    if (this.hasher.needsRehash(passwordHash)) {
      await this.users.updatePasswordHash(
        user.id,
        await this.hasher.hash(body.password),
      );
    }
    await this.users.rememberTimeZone(user, timeZone);

    const tokens = await this.tokens.issue(String(user.id), {
      method: 'password',
    });
    return {
      message: 'Login successful',
      tokens: { access: tokens.accessToken, refresh: tokens.refreshToken },
      user: toPublicUser(user),
    };
  }

  /** Spends the refresh token for a new pair. Unknown, expired or reused → 401 (a reuse also signs that sign-in out everywhere). */
  async refresh(refreshToken: string) {
    const tokens = await this.tokens.refresh(refreshToken);
    return { access: tokens.accessToken, refresh: tokens.refreshToken };
  }

  /** Signs this device out. Unknown tokens get the same answer (RFC 7009). */
  async logout(refreshToken: string) {
    await this.tokens.revoke(refreshToken);
  }

  /** Same answer, at once, whether or not the email has an account. */
  requestPasswordReset(email: string) {
    this.passwordResets.request(email);
    return {
      message:
        'If an account exists for this email, a reset link has been sent.',
    };
  }

  async confirmPasswordReset(body: ConfirmPasswordResetDto) {
    const result = await this.passwordResets.reset(body.token, body.password);
    if (!result) {
      throw new ValidationFailedException({
        token: [
          'This reset link is invalid or has expired. Ask for a new one.',
        ],
      });
    }
    return { message: 'Password updated. Sign in with your new password.' };
  }
}
