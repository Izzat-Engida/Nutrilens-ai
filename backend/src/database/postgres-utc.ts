import pg from 'pg';

/** OID of PostgreSQL's `timestamp without time zone`. */
const TIMESTAMP_OID = 1114;

/**
 * Timestamps are stored as `timestamp without time zone` (what TypeORM maps
 * Date columns to), always meaning UTC. By default node-postgres writes and
 * reads them in the server process's local zone, so a machine on UTC+3 would
 * shift every time by three hours. This makes both directions UTC; the
 * baseline migration sets the database's own zone to UTC for `now()` and
 * CURRENT_TIMESTAMP.
 */
export const usePostgresUtc = () => {
  pg.defaults.parseInputDatesAsUTC = true;
  pg.types.setTypeParser(TIMESTAMP_OID, (value) =>
    value === null ? null : new Date(`${value.replace(' ', 'T')}Z`),
  );
};
