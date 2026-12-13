import { type ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { clerkIssuer, type Env } from '../config/env.js';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';

/**
 * Accepts Clerk session tokens (`Authorization: Bearer <token>` from the
 * app's Clerk SDK): RS256, signed by the instance's keys, issued by the
 * instance named in CLERK_PUBLISHABLE_KEY. Clerk session tokens carry no
 * `aud`, so the issuer is what ties them to us.
 *
 * `sub` is the Clerk user id. The first request links it to the NutriLens
 * account with the same verified email, or creates one (UsersService).
 */
@Injectable()
export class ClerkAuthProvider extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersService,
    config: ConfigService<Env, true>,
    registry: AuthenticationRegistry,
  ) {
    const issuer = clerkIssuer(
      config.get('CLERK_PUBLISHABLE_KEY', { infer: true }),
    )!;
    const key = config.get('CLERK_JWT_KEY', { infer: true });
    super({
      ...(key
        ? { key: key.replace(/\\n/g, '\n'), algorithms: ['RS256'] }
        : { jwks: `${issuer}/.well-known/jwks.json` }),
      issuer,
      audience: false,
      clockTolerance: '30s',
      required: ['exp', 'sub'],
    });
    registry.registerProvider(this);
  }

  protected validate({ sub }: JwtClaims) {
    if (!sub || !/^user_[A-Za-z0-9]{1,64}$/.test(sub)) return null;
    return this.users.findOrLinkClerkUser(sub);
  }

  /** Also remembers the zone the app reports, for days when it doesn't send one. */
  async authenticate(context: ExecutionContext) {
    const result = await super.authenticate(context);
    if (result && context.getType() === 'http') {
      const request = context
        .switchToHttp()
        .getRequest<{ clientTimeZone?: string | null }>();
      await this.users.rememberTimeZone(
        result.user,
        request.clientTimeZone ?? null,
      );
    }
    return result;
  }
}
