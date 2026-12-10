import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { Clock } from './clock.js';
import { localDate } from './local-date.js';

/**
 * Decides which time zone a request's days are counted in:
 * the app's `X-Timezone` header, else the zone saved on the user (at sign-in),
 * else DEFAULT_TIME_ZONE.
 */
@Injectable()
export class TimeZoneService {
  private readonly fallback: string;

  constructor(
    private readonly clock: Clock,
    config: ConfigService<Env, true>,
  ) {
    this.fallback = config.get('DEFAULT_TIME_ZONE', { infer: true });
  }

  resolve(clientTimeZone: string | null, user?: { timeZone: string | null }) {
    return clientTimeZone ?? user?.timeZone ?? this.fallback;
  }

  /** Today's date (`YYYY-MM-DD`) in `timeZone`. */
  today(timeZone: string) {
    return localDate(this.clock.now(), timeZone);
  }
}
