import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { ClerkUsers, HttpClerkUsers } from './clerk-users.js';

/** Clerk's Backend API, for the auth provider (first sign-in) and account deletion. */
@Global()
@Module({
  providers: [
    {
      provide: ClerkUsers,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new HttpClerkUsers(
          config.get('CLERK_SECRET_KEY', { infer: true }),
          config.get('CLERK_API_URL', { infer: true }),
        ),
    },
  ],
  exports: [ClerkUsers],
})
export class ClerkModule {}
