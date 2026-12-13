import 'express-serve-static-core';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by RequestIdMiddleware; also sent back as the `X-Request-Id` header. */
    id: string;
    /** Set by TimeZoneMiddleware from the `X-Timezone` header; null when missing or not a valid IANA zone. */
    clientTimeZone: string | null;
  }
}
