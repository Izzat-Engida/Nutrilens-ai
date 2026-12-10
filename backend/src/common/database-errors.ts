import { QueryFailedError } from 'typeorm';

/** True for a unique-constraint violation on SQLite (better-sqlite3) or PostgreSQL. */
export const isUniqueViolation = (error: unknown) => {
  if (!(error instanceof QueryFailedError)) return false;
  const code = (error as QueryFailedError & { driverError?: { code?: string } })
    .driverError?.code;
  return code === 'SQLITE_CONSTRAINT_UNIQUE' || code === '23505';
};
