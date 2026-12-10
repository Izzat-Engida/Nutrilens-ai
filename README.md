# NutriLens

NutriLens is a nutrition app: photograph a meal, confirm what was detected, and log it with calories and macros. It is built for casual trackers and treats Ethiopian food as first-class.

## How it fits together

- `app/`: the Expo / React Native app.
- `backend/`: the NestJS API the app talks to (SQLite in development, PostgreSQL in production). Plan and API contract: `docs/backend-plan.md`.
- `nutrilensback/`: the old Django backend, kept for reference only; it will be deleted.

### Run the API

```bash
cd backend
cp .env.example .env          # then set JWT_ACCESS_SECRET: openssl rand -base64 32
npx npm@11 install            # npm 10 crashes on this dependency tree
npm run seed                  # creates the demo account (run again to reset it)
npm run start:dev             # http://localhost:3000, API docs at /api/docs
```

### Demo account

- Email: `demo@nutrilens.app`
- Password: `password123`

It has a year of meals and weekly weigh-ins. `npm run seed` refuses to run with `NODE_ENV=production`.

### Point the app at the API

Copy `app/.env.example` to `app/.env`. By default the app calls `http://localhost:3000` (web, iOS simulator) or `http://10.0.2.2:3000` (Android emulator). On a phone, set `EXPO_PUBLIC_API_URL` to your computer's LAN address.

To work on the UI without a server, set `EXPO_PUBLIC_USE_MOCK=1`: every request is then answered by the on-device mock in `app/src/store/mock/mockBackend.ts` (its own demo account, same email and password).

### Password reset in development

There is no mail provider yet: the API prints the reset link in its terminal. It opens `/reset-password` in the Expo web app (`PASSWORD_RESET_URL` in `backend/.env`).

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
- `app/src/store/`: Redux store, API endpoints (`api/apiSlice.ts`: tokens, refresh, time zone) and the mock backend
- `backend/src/`: one NestJS module per feature (controller, service, DTOs, entities)
- `PRODUCT.md`: who the product is for and its principles
