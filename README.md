# NutriLens

NutriLens is a nutrition app: photograph a meal, confirm what was detected, and log it with calories and macros. It is built for casual trackers.

## How it fits together

- `app/`: the Expo / React Native app.
- `backend/`: the NestJS API the app talks to (SQLite in development, PostgreSQL in production). Plan and API contract: `docs/backend-plan.md`.

### Run the API

```bash
cd backend
cp .env.example .env          # then fill in the Clerk keys and (optionally) GEMINI_API_KEY
npx npm@11 install            # npm 10 crashes on this dependency tree
npm run start:dev             # http://localhost:3000, API docs at /api/docs
```

Sign in through the app (Clerk: Google or email). Your first request creates your NutriLens account; there is no demo account.

Development uses SQLite (`DB_TYPE=sqlite`). Production uses PostgreSQL (`DB_TYPE=postgres` and `DATABASE_URL`); the tables are created by migrations on start.

### Point the app at the API

Copy `app/.env.example` to `app/.env` and set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`. By default the app calls `http://localhost:3000` (web, iOS simulator) or `http://10.0.2.2:3000` (Android emulator). On a phone, set `EXPO_PUBLIC_API_URL` to your computer's LAN address. The app needs a running API.

## Run the app

```bash
cd app
npm install
npm run start
```

Useful commands:

```bash
npm run android
npm run ios
npm run web
```

## Project structure

- `app/src/app/`: screens (Expo Router)
- `app/src/components/`: UI components; shared primitives in `components/ui/`
- `app/src/theme/`: design tokens (colours, type, spacing, radii, elevation)
- `app/src/store/`: Redux store, API endpoints (`api/apiSlice.ts`: Clerk token, time zone)
- `backend/src/`: one NestJS module per feature (controller, service, DTOs, entities)
- `PRODUCT.md`: who the product is for and its principles
