import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import { AuthService } from './auth.service.js';
import {
  ConfirmPasswordResetDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  RequestPasswordResetDto,
} from './dto/auth.dto.js';

@ApiTags('accounts')
@Public()
@Throttle({ default: { limit: 10, ttl: 60_000 } })
@Controller('accounts')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(
    @Body() body: RegisterDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.auth.register(body, timeZone);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginDto, @ClientTimeZone() timeZone: string | null) {
    return this.auth.login(body, timeZone);
  }

  @Post('token/refresh')
  @HttpCode(200)
  refresh(@Body() body: RefreshTokenDto) {
    return this.auth.refresh(body.refresh);
  }

  /** Public, so a device whose access token already expired can still sign out. */
  @Post('logout')
  @HttpCode(204)
  async logout(@Body() body: RefreshTokenDto) {
    await this.auth.logout(body.refresh);
  }

  @Post('password-reset')
  @HttpCode(200)
  requestPasswordReset(@Body() body: RequestPasswordResetDto) {
    return this.auth.requestPasswordReset(body.email);
  }

  @Post('password-reset/confirm')
  @HttpCode(200)
  confirmPasswordReset(@Body() body: ConfirmPasswordResetDto) {
    return this.auth.confirmPasswordReset(body);
  }
}
