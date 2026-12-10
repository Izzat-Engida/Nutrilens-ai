import { randomUUID } from 'node:crypto';
import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const SAFE_ID = /^[\w.-]{1,128}$/;

/**
 * Gives every request an id (the caller's `X-Request-Id` if it is well formed,
 * otherwise a new UUID), echoes it in the response, and logs one line per
 * request when the response finishes. Runs before guards, so 401s and 429s
 * get an id too.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const incoming = req.header('x-request-id');
    req.id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader('X-Request-Id', req.id);

    const started = performance.now();
    res.on('finish', () => {
      const ms = Math.round(performance.now() - started);
      this.logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`,
        { requestId: req.id },
      );
    });

    next();
  }
}
