import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

/**
 * Global rate limit: 120 requests a minute per signed-in user, or per IP
 * before sign-in. Routes tighten it with `@Throttle()` (the auth routes do).
 *
 * Imported after AuthenticationModule: global guards run in import order, so
 * the user is already known when this guard counts the request.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      errorMessage: 'Too many attempts. Wait a minute and try again.',
      getTracker: (req: Record<string, any>) =>
        req.user?.id ? `user:${req.user.id}` : `ip:${req.ip}`,
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
