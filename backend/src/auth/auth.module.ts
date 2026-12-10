import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailModule } from '../mail/mail.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { AppPasswordResetHandler } from './password-reset.handler.js';
import {
  EmailTokenRow,
  RefreshTokenRow,
  RevokedTokenFamilyRow,
} from './storage/auth-tables.entity.js';
import { NoSessionStore } from './storage/no-session.store.js';
import { TypeOrmAuthStore } from './storage/typeorm-auth.store.js';
import './auth.types.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RefreshTokenRow,
      RevokedTokenFamilyRow,
      EmailTokenRow,
    ]),
    UsersModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthProvider,
    AppPasswordResetHandler,
    TypeOrmAuthStore,
    NoSessionStore,
  ],
})
export class AuthModule {}
