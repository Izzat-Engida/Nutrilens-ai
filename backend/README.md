# NutriLens API

NestJS backend for the NutriLens app. Plan and API contract: [`../docs/backend-plan.md`](../docs/backend-plan.md).

## Run locally

```bash
cp .env.example .env      # defaults: SQLite at data/nutrilens.db, port 3000
npx npm@11 install        # npm 10 crashes on this dependency tree
npm run start:dev
```

- Liveness: http://localhost:3000/health
- Readiness (checks the database): http://localhost:3000/ready
- API docs (not in production): http://localhost:3000/api/docs

## Commands

| Command | What it does |
|---|---|
| `npm run start:dev` | Run with reload on change |
| `npm run build` / `npm run start:prod` | Build, then run the build |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests (in-memory SQLite) |
| `npm run lint` / `npm run typecheck` / `npm run format` | Code checks |
| `npm run migration:generate -- src/database/migrations/sqlite/<Name>` | Create a migration from entity changes |
| `npm run migration:run` / `npm run migration:revert` | Apply or undo migrations (the app also applies them at startup) |
