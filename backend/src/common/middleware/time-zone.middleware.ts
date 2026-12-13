import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { isValidTimeZone } from '../time-zone.js';

/**
 * Reads the device's time zone from the `X-Timezone` header (sent by the app on
 * every request), so "today" and `?date=YYYY-MM-DD` mean the user's local day.
 * A missing or unknown zone is not an error: services fall back to the zone
 * saved on the user, then to DEFAULT_TIME_ZONE.
 */
@Injectable()
export class TimeZoneMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const header = req.header('x-timezone');
    req.clientTimeZone = isValidTimeZone(header) ? header : null;
    next();
  }
}
