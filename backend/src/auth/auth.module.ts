import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { ClerkAuthProvider } from './clerk-auth.provider.js';
import './auth.types.js';

/**
 * Sign-in is Clerk's (Google and email, in the app). The API only accepts
 * Clerk session tokens: ClerkAuthProvider plugs them into
 * @nestjs/authentication's global guard, so @Public() and @CurrentUser() work.
 */
@Module({
  imports: [UsersModule],
  providers: [ClerkAuthProvider],
})
export class AuthModule {}
