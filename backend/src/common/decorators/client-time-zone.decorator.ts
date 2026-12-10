import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** The request's `X-Timezone` (validated by TimeZoneMiddleware), or null. */
export const ClientTimeZone = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | null =>
    ctx.switchToHttp().getRequest<Request>().clientTimeZone ?? null,
);
