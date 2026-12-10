import type { MigrationInterface } from 'typeorm';

/**
 * PostgreSQL migrations, oldest first. Empty until the first deploy, when one
 * baseline migration is generated against an empty Postgres (plan phase 8).
 */
export const postgresMigrations: (new () => MigrationInterface)[] = [];
