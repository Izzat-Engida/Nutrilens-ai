# NutriLens backend plan (NestJS)

Status: phase 1 done (2026-12-10). Replaces the old Django backend (`nutrilensback/`), deleted on 2026-12-11. The new API lives in `backend/`.

## 1. Goal

Build a NestJS API that the Expo app can switch to by changing only `app/src/store/api/apiSlice.ts`.
The contract is already defined by the frontend:

- Routes and request/response types: `app/src/store/*/…Api.ts` and `app/src/store/types.ts`
- Behaviour: originally `app/src/store/mock/mockBackend.ts` (deleted 2026-12-16); the contract is now the app's API types (`app/src/store/types.ts` and the `*Api.ts` files) and the backend's e2e tests
- Error format the UI reads: `app/src/store/utils/errors.ts`

If a route, field name or status code differs from what the app expects, the frontend breaks. Keeping that contract is the main rule.

## 2. Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | NestJS 12 (ESM), TypeScript 6, Node 22+ | Requested; current release |
| ORM | TypeORM 1.x via `@nestjs/typeorm` | Nest's first-party integration; the same entity classes run on SQLite and Postgres, switched by `DB_TYPE` |
| Dev database | SQLite (file `dev.db`) | Requested; zero setup |
| Prod database | PostgreSQL | Requested |
| Validation | class-validator DTOs + a global `ValidationPipe` | Nest standard; DTO per use case |
| Auth | `@nestjs/authentication` (first-party): JWT access + rotating refresh tokens, scrypt password hashes | Timing-safe sign-in, refresh-token reuse detection and password reset built in |
| Config | `@nestjs/config`, env checked with zod at startup | Fails fast on missing env |
| Health | `@nestjs/terminus`: `GET /health` (process up), `GET /ready` (database answers) | Outside the `/api` prefix, for the host platform |
| Uploads | Multer (`@nestjs/platform-express`), local disk in dev | Scan photos |
| Docs | `@nestjs/swagger` at `/api/docs` | Lets the frontend check shapes |
| Security | `helmet`, CORS, `@nestjs/throttler` on auth routes | Basic hardening |
| Tests | Vitest unit tests and supertest e2e against in-memory SQLite | Nest 12's default; fast, no services needed |

### SQLite now, Postgres later

TypeORM picks the driver from config (`DB_TYPE=sqlite|postgres`), so entities don't change. Migration SQL is still specific to each database. To keep the switch easy:

- Use only column types both databases support: integer autoincrement IDs, `varchar`/`text`, `real`/`float`, `boolean`, timestamps. No database enums, JSON columns or Postgres arrays. Enum-like fields (`meal_type`, `goal`, `priority`, …) are strings checked by DTO validation.
- No `synchronize`. Migrations are generated from the entities into `backend/src/database/migrations/sqlite/` and applied at startup.
- Before the first deploy: generate one baseline migration into `migrations/postgres/` against an empty Postgres, then keep both folders in step. Run the e2e suite against Postgres (Docker) in CI from that point.

## 3. API conventions (match the mock exactly)

- Everything under `/api/`, with a **trailing slash** (`/api/meals/`, `/api/meals/12/`). Configure Nest to accept both with and without the slash.
- JSON field names are **snake_case** (`meal_type`, `consumed_at`, `calorie_goal`). DTOs and response mappers use snake_case directly; entities use camelCase properties and a mapper per resource converts.
- IDs are **integers**.
- Numbers go out as numbers (not decimal strings).
- Errors:
  - `400` validation: `{ "<field>": ["message"] }`, e.g. `{ "email": ["An account with this email already exists. Sign in instead."] }`. The app shows the first message, so messages must be user-facing sentences.
  - `401`, `403`, `404`: `{ "detail": "message" }`.
  - A global exception filter plus a custom `ValidationPipe` `exceptionFactory` produce these shapes.
- `401` on any route makes the app log out, so it must only happen for a missing or invalid token.

## 4. Data model

```
User            id, email (unique, lowercase), passwordHash, firstName, lastName,
                timezone (IANA, default "Africa/Addis_Ababa"), createdAt, updatedAt
RefreshToken    id, userId → User, tokenHash, expiresAt, revokedAt, createdAt
PasswordReset   id, userId → User, tokenHash, expiresAt, usedAt, createdAt
Profile         userId (PK, 1:1 User), goal, gender, age, heightCm, weightKg,
                activityLevel, targetWeightKg, pace, unitSystem, updatedAt
Meal            id, userId → User, mealType, consumedAt, notes, createdAt, updatedAt
MealItem        id, mealId → Meal (cascade), foodName, quantity, unit,
                calories, protein, carbohydrates, fat, foodId → Food (nullable)
WeightEntry     id, userId → User, weightKg, date (YYYY-MM-DD string), createdAt
                unique(userId, date)        ← one weigh-in per day
Recommendation  id, userId → User, type, title, message, priority, isRead,
                createdAt, expiresAt
FoodAnalysis    id, userId → User, status, imagePath, detectedFood, confidence,
                estimatedPortionGrams, calories, protein, carbohydrates, fat, createdAt
FoodPrediction  id, analysisId → FoodAnalysis (cascade), label, confidence, rank
Food            id, name (unique), aliases (comma-separated), servingGrams,
                calories, protein, carbs, fat (per 100 g), isEthiopian
```

Notes:

- All user-owned rows cascade-delete with the user (`DELETE /api/accounts/account/`).
- Daily nutrition is **computed** from meal items on request, not stored. It stays correct when meals are edited.
- `Food` is seeded from `app/src/store/utils/foodNutrition.ts` (44 foods, Ethiopian dishes included).
- Index `Meal(userId, consumedAt)` and `WeightEntry(userId, date)`. Those are the hot queries.

### Days and time zones

"Today" must mean the user's local day. The mock currently cuts days in UTC (`iso.slice(0, 10)`), which puts a 1 a.m. meal in Addis Ababa (UTC+3) on the previous day. The server will:

- store `consumedAt` as a UTC timestamp,
- work out days in the user's time zone: the `X-Timezone` header the app sends on every request (read by `TimeZoneMiddleware`), else the zone saved on `User`, else `DEFAULT_TIME_ZONE` (`Africa/Addis_Ababa`),
- accept `date`, `from`, `to` query params as local `YYYY-MM-DD`.

Decided (2026-12-10): fix it. The app's `isoDate()`/`dayOf` helpers change to local dates and the app sends `X-Timezone` (phase 7).

## 5. Modules and endpoints

```
src/
  main.ts                    logger, start-up
  app.setup.ts               prefix, helmet, CORS, swagger (shared with e2e tests)
  app.module.ts              config, database, global pipe + filter, middleware
  config/                    env schema (zod)
  database/                  TypeORM options, CLI data source, migrations/<sqlite|postgres>
  common/
    filters/                 HttpExceptionFilter → { detail } / { field: [msg] }
    pipes/                   ValidationPipe with field-map errors
    middleware/              RequestIdMiddleware, TimeZoneMiddleware
    decorators/              @ClientTimeZone(), later @CurrentUser(), @Public()
    guards/                  (phase 2) JwtAuthGuard global, throttling
  health/                    /health, /ready
  auth/                      register, login, refresh, logout, password reset
  users/                     account update/delete
  profile/                   profile CRUD + daily targets calculation
  meals/                     meals + items
  nutrition/                 daily, summary, history (read-only, computed)
  tracking/                  weight entries + progress
  recommendations/           list, generate, mark read
  food-analysis/             upload + recognise, history, confirm
  foods/                     food search (new; replaces the in-app table later)
test/                        e2e specs
```

### auth + users (`/api/accounts/…`)

> Since 2026-12-13 (phase 7g) sign-in is Clerk's; the register/login/refresh/logout/password-reset routes below are gone. `GET account/` returns the signed-in user. The rest of this section is history.

| Method | Route | Auth | Notes |
|---|---|---|---|
| POST | `register/` | public | `{ full_name, email, password }` → `{ message, user }`. Splits `full_name` into first/last. Duplicate email → 400 on `email`. |
| POST | `login/` | public | → `{ message, tokens: { access, refresh }, user }`. Wrong credentials → 401 `{ detail }`. |
| POST | `token/refresh/` | public | **New.** `{ refresh }` → `{ access, refresh }`. Rotates: old refresh token revoked. |
| POST | `logout/` | auth | **New.** Revokes the refresh token. |
| PUT | `account/` | auth | `{ full_name?, email? }` → `{ message, user: { id, full_name, email } }` |
| DELETE | `account/` | auth | Deletes user and all their data. 204. |
| POST | `password-reset/` | public | Always returns the same message (no account enumeration). Creates a hashed one-time token, valid 1 hour. |
| POST | `password-reset/confirm/` | public | `{ token, password, password_confirmation }`. Revokes all refresh tokens. |

Tokens: access JWT 15 min, refresh token 30 days (a sign-in can be extended to 90 days at most), stored hashed. Email goes through the `Mailer` class: Resend (`@nestjs/mail` `ResendTransport`, via `TransportMailer`) when `RESEND_API_KEY` is set, otherwise the reset link is logged to the console. A failed send is logged, not returned, so the reset route still can't reveal which emails have accounts. The reset link must be http(s): in dev it points at the Expo web app (`http://localhost:8081/reset-password`), in production at an https App Link; the app needs a reset-password screen (phase 7).

### profile (`/api/accounts/profile/`)

| Method | Notes |
|---|---|
| GET | Returns `ProfileData` or 404 `{ detail: "Profile not found." }` (the app uses the 404 to send new users to onboarding). |
| POST | Create (onboarding). Also writes today's weight entry. |
| PUT | Partial update. If `weight_kg` changes, upsert today's weight entry. 404 if no profile. |

Responses: `{ message, profile }`. Daily targets use a port of `app/src/store/utils/dailyTargets.ts` (Mifflin-St Jeor), with its unit tests ported too so app preview and server agree.

### meals (`/api/meals/`)

| Method | Route | Notes |
|---|---|---|
| GET | `meals/?date=` or `?from=&to=` | Newest first. Local-day filtering. |
| POST | `meals/` | `MealWritePayload`. Needs at least one item → 400 `{ items: [...] }`. `consumed_at` defaults to now. |
| GET | `meals/:id/` | 404 if missing or not the user's (never 403, so IDs don't leak). |
| PUT | `meals/:id/` | Partial. If `items` is sent, the item list is replaced (in a transaction). |
| DELETE | `meals/:id/` | 204. |

### nutrition (`/api/nutrition/…`)

| Route | Notes |
|---|---|
| `daily/?date=` | `DailyNutrition` for one day (default today). Calories rounded to whole numbers, macros to 1 decimal, same as the mock. |
| `summary/?date=` | Same as `daily/` for now (the app calls both). |
| `history/?from=&to=` | One `DailyNutrition` per day, oldest first, default last 7 days, max 366 days. Done with one grouped query, not one query per day. |

Targets per day: `daily_targets` stores the targets from a local day on, written whenever they change (profile saves, and weigh-ins that move the profile's weight). Each day uses the latest row on or before it; days before the first row use the earliest; a user with no rows uses the current profile. (The mock still uses the current profile for every day.)

### tracking (`/api/tracking/…`)

| Method | Route | Notes |
|---|---|---|
| GET | `weight/` | Newest first. |
| POST | `weight/` | `{ weight_kg, date? }`. Same day → replaces that day's entry. Also updates `profile.weight_kg` if the entry is the latest. |
| PATCH | `weight/:id/` | |
| DELETE | `weight/:id/` | 204 |
| GET | `progress/` | `WeightProgress` (current, start, lowest, highest, change, target, % to target, count, history). |
| GET | `water/` | `?date=` (default today, the user's local day). `{ date, total_ml, goal_ml, glass_ml }`. Goal: the profile's `water_goal_ml` if set, else 35 ml per kg of weight, rounded to whole 250 ml glasses, 1.5–4 L; 2 L without a weight. |
| GET | `water/history/` | `?from=&to=` (default the last 7 days, up to 366). One `{ date, total_ml, goal_ml, glass_ml }` per day, oldest first, days without water as 0. |
| POST | `water/` | `{ amount_ml }` (whole ml, ±2,000, not 0): 250 adds a glass, −250 takes one back. Today's total stays between 0 and 10 L. 200 with the day. |

### recommendations (`/api/recommendations/`)

| Method | Route | Notes |
|---|---|---|
| GET | `recommendations/` | Newest first, excluding expired. |
| POST | `generate/` | Replaces current tips with fresh ones. |
| PATCH | `:id/read/` | `{ is_read }` |

Built behind a `RecommendationEngine` interface. `GeminiRecommendationEngine` (default when `GEMINI_API_KEY` is set; `TIPS_ENGINE=rules` turns it off) writes up to 4 tips from a summary of the user's data (today vs goals, 30-day meal split and most-logged foods, weigh-ins, goal), answering in a JSON schema with the app's tip types. Busy, slow (20 s) or invalid answers fall back to the rule-based engine (the mock's `generateTips` plus meal-pattern and weight-trend tips), so `generate/` always returns tips. The app waits 40 s.

### food-analysis (`/api/food-analysis/…`)

| Method | Route | Notes |
|---|---|---|
| POST | `analyze/` | `multipart/form-data`: optional `image` (JPEG/PNG/WebP, max 8 MB) and optional `description` (≤ 500 chars); at least one. JSON `{ description }` also works. 10/min per user. Returns `FoodAnalysis`. |
| POST | `:id/reanalyze/` | `{ description }`: the same scan again, with the stored photo plus the user's hint. 409 once confirmed. 10/min per user. |
| GET | `history/` | Newest first. |
| GET | `history/:id/` | |
| POST | `barcode/` | `{ barcode }` (8 or 12–14 digits). Looks the product up in Open Food Facts (cached 30 days in `products`) and saves a scan with one item: a serving (100 g when the pack doesn't say), `nutrition_source: barcode`, the label's nutrition. Unknown → `failed` / `unrecognized`; Open Food Facts unreachable → `failed` / `busy`. Counts towards the 10/min scan limit. |
| GET | `:id/image/` | The scan's photo (owner only; 404 without one), for the app's scan history. |
| POST | `:id/confirm/` | `{ items?: [{ name, grams }] }` → status `confirmed`. Table foods get the table's nutrition; recognised foods keep their estimate, scaled to the portion; any other food is a 400. No `items`: the recognised foods as they are. |

`FoodAnalysis`: `id`, `status` (`completed` / `failed` / `confirmed`), `failure_reason` (`unrecognized` / `busy` / `error` / null), `has_image`, `description`, `barcode` (null unless a barcode scan), `items[]` (`name`, `confidence`, `grams`, `nutrition`, `nutrition_source`: `food_table`, `ai` or `barcode`, `alternatives`), `nutrition` (the items added up), `created_at`.

Built behind a `FoodRecognizer` interface (photo and/or description in, foods with portion and nutrition out):

- `GeminiFoodRecognizer`: Google Gemini (`@google/genai`, `GEMINI_MODEL`, default `gemini-4-hydrogen`: in a 2026-12-11 comparison it was the fastest accurate free model; Flash-Lite misnamed foods, 3.6/3.8 Flash took 30–60 s) with the photo, the description and the food table's names, answering in a JSON schema; the answer is checked and clamped. Used when `GEMINI_API_KEY` is set. Rate limited, overloaded or too slow (429/503/504) saves the scan as `failed` / `busy`; one attempt, 45 s timeout.
- `StandInFoodRecognizer`: one to three Ethiopian dishes from the table, derived from the input; used in tests (`FOOD_RECOGNIZER=stand-in`) and without a key.
- Image storage moves from local disk to S3-compatible storage for production.

### foods (`/api/foods/`) — new

`GET /api/foods/?q=injera` search by name and aliases. Lets the food list grow without app releases. The app keeps its local table until we choose to switch.

## 6. Build phases

Each phase ends with passing tests and working Swagger docs.

1. ✅ **Scaffold** (done 2026-12-10). `backend/` NestJS 12 project, env validation, TypeORM on SQLite with migration setup, `/api` prefix with trailing slashes accepted, global `ValidationPipe` + `HttpExceptionFilter` producing the app's error shapes, request-id/logging and time-zone middleware, helmet, CORS, Swagger at `/api/docs`, `/health` + `/ready`. 12 tests.
2. ✅ **Auth and account** (done 2026-12-10). `@nestjs/authentication` 1.0: global guard (every route needs a bearer token unless `@Public()`), `@CurrentUser()`, scrypt password hashing with a random salt per password, timing-safe sign-in, 15-minute JWT access tokens, rotating 30-day refresh tokens (90-day maximum per sign-in) with reuse detection, single-use 1-hour password reset links. Our side: `users/` (User entity, UsersService, account controller), `auth/` (AuthService, AuthController, JWT provider, reset handler, TypeORM store for refresh/reset tokens), `mail/` (console mailer for development), `rate-limit/` (120/min per user, 10/min per IP on each auth route). Reset links must be http(s) (`PASSWORD_RESET_URL`). Tests: the package's store contract suite (with concurrency) and e2e for every route.
3. ✅ **Profile and targets** (done 2026-12-10). `profile/` module (Profile entity keyed by user, ProfileService, ProfileController for GET/POST/PUT `/api/accounts/profile/`), DTOs with the app's value sets and ranges, `daily-targets.ts` copied from the app with the app's own tests. Saving a weight records today's weigh-in in the user's local day (`WeightEntry` entity created in `tracking/`, routes come in phase 5). `time/` module: `Clock` (pinnable in tests) and `TimeZoneService` (X-Timezone → user's saved zone → DEFAULT_TIME_ZONE).
4. ✅ **Meals and nutrition** (done 2026-12-10). `meals/` (Meal + MealItem entities, MealsService, MealsController: list with `?date=` / `?from=&to=`, get, create, update with item replace in a transaction, delete; owner-scoped, other users' meals are 404). Each meal stores its `local_date` (the user's day, worked out when saved). `nutrition/` (read-only: daily, summary, history) sums items per local day in one grouped query against the profile's targets (defaults before onboarding); history defaults to the last 7 days, max 366, oldest first. Tested under several server time zones.
5. ✅ **Weight tracking** (done 2026-12-10). `tracking/` (TrackingService, TrackingController): list (newest first), log (one per day: logging again replaces that day's weight, same entry), edit, delete, and `progress/` (current, start, lowest, highest, change, % of the way to the target for losing or gaining). Future days are refused; moving an entry onto a day that already has one is a 400. After every change the profile's weight is set to the newest weigh-in, so the daily targets follow it.
6. ✅ **Recommendations, food analysis, foods** (done 2026-12-10).
   - `foods/`: Food table seeded by migration from the app's list (43 foods, 19 Ethiopian); `GET /api/foods/?q=&limit=` searches names and aliases, Ethiopian first.
   - `food-analysis/`: `POST analyze/` takes `multipart/form-data` field `image` (JPEG/PNG/WebP checked by content, max 8 MB, 30/min per user), stores it through `storage/` (`ImageStorage`, local disk now), and asks `FoodRecognizer`. The current recogniser is a **stand-in** (Ethiopian guesses derived from the photo's bytes, like the mock), swappable in one line. A recogniser failure saves the scan as `failed`. `confirm/` fills nutrition from the food table (portion defaults to the food's serving). Photos are deleted with the account.
   - `recommendations/`: `RecommendationEngine` with a rule-based implementation (the mock's tips, corrected for small remainders, plus meal-pattern and weight-trend tips); `generate/` replaces the user's tips; `:id/read/` marks read.
7. ✅ **Seed and connect the app** (done 2026-12-10).
   - Backend: `npm run seed` (re)creates the demo account through the app's own services: a year of meals (local Addis Ababa days), 53 weekly weigh-ins, the profile and generated tips. Refuses to run in production.
   - App: `store/api/apiSlice.ts` calls the API (`EXPO_PUBLIC_API_URL`, defaults per platform) with `Authorization` and `X-Timezone`; on a 401 it refreshes once (one shared refresh: tokens are single use) and retries, signs out if the refresh is refused, and keeps the session when offline. `EXPO_PUBLIC_USE_MOCK=1` switches back to the on-device mock. Sign-out revokes the refresh token and clears the API cache. Scan photos upload as multipart (`expo-file-system` `File` on native, Blob on web). `isoDate()` and the logging streak use local days. The session persists on web (localStorage). New `/reset-password` screen.
   - Not yet checked on a real device: the native photo upload (web build and API verified).
7b. ✅ **Real food recognition, backend** (done 2026-12-11). Gemini recogniser (any cuisine), several foods per scan (`food_analysis_items`, replacing `food_predictions`), text descriptions with or without a photo, `reanalyze/` with a hint, AI nutrition for foods not in the table. 7c. ✅ **New scan flow in the app** (done 2026-12-11). Camera (Gallery, shutter, Describe), a describe-it screen, a check screen with several foods, an "AI estimate" badge (soft teal) and "Not right? Add a hint", a hint sheet that analyses again, a no-food-found screen with a retry or manual entry, and a "busy, try again" snackbar. The meal is logged with the server's nutrition from `confirm/`. The mock backend matches. The backend's old one-food fields are removed.
7d. ✅ **No popups, and water** (done 2026-12-11). The app shows no toasts or system dialogs: saving turns the button into "✓ Saved", errors appear in place, and confirmations (log out, delete meal, discard scan) are in-app sheets. Water tracking: `water_days` (one running total per user per local day), the two `water/` routes, and a water row in Home's Log a meal card (+ a glass, − to take one back).
7e. ✅ **History and server foods** (done 2026-12-11). Water history (`water/history/`) shown on Insights; a water goal setting (`profile.water_goal_ml`, null = automatic) in Profile › Body and goals; Past scans (camera › History) with a scan's photo (`:id/image/`), "Log this meal again" for saved scans and "Check and save" / "Try again" reopening unsaved ones; the food picker searches `GET /api/foods/` (built-in list when offline).
7f. ✅ **AI tips, barcodes, targets per day** (done 2026-12-12). Gemini tips engine with rule-based fallback; `POST food-analysis/barcode/` (Open Food Facts) and barcode detection in the scan camera, reusing the check screen; `daily_targets` history. Not yet checked on a device: barcode detection (needs a native build). Google sign-in was built and then removed at the user's request (2026-12-12).
7g. ✅ **Clerk sign-in, backend** (done 2026-12-13). Sign-in (Google and email) moves to Clerk; the API issues no tokens. `ClerkAuthProvider` (a `JwtBearerProvider` on the global guard) accepts Clerk session tokens: RS256 from the instance's JWKS (or `CLERK_JWT_KEY`), issuer read from `CLERK_PUBLISHABLE_KEY`, no audience (Clerk sets none), 30 s clock leeway. `users.clerk_user_id` (unique) links accounts: the first request asks Clerk's Backend API (`CLERK_SECRET_KEY`) for the user's verified primary email and links the NutriLens account with that email, or creates one; unverified emails get 401; Clerk unreachable is a 503 (not a 401, which would sign the app out). New `GET /api/accounts/account/` → `{ user }` for the app after sign-in. `PUT account/` changes the name only: the email is the Clerk sign-in email (shown read-only in Profile › Your details). Deleting the account deletes the Clerk user first (503 and nothing deleted if Clerk can't). Removed: register, login, token refresh, logout, password reset, the Resend mailer, `JWT_*` and `PASSWORD_RESET_URL`. Left in place for now: the unused `password_hash` column (empty for new users) and the old refresh/reset token tables, to avoid a SQLite rebuild of `users`. `npm run seed` takes `SEED_EMAIL`. Tests sign Clerk-style tokens with a key pair made per run and fake Clerk's API.
7h. ✅ **Clerk sign-in, app** (built 2026-12-13, not yet tried on a device). `@clerk/expo` 4 (`ClerkProvider` + secure-store token cache; Clerk keeps the session between launches). The welcome screen ends on a page with only the video, "Continue with Google" (`useSSO`, `oauth_google`, redirect `<scheme>://sso-callback`) and "Use email instead", which opens email + password sign-in (Clerk `signIn.password`). Sign-up (name, email, password) sends a 6-digit code to the email, and entering it creates the account (`signUp.password` → `verifications.sendEmailCode` → `verifyEmailCode`); the name is then saved with `PUT account/`. Forgot password: a code to the email plus a new password (`resetPasswordEmailCode`). If Clerk asks to confirm a new device (`needs_client_trust`), sign-in asks for an emailed code too. Every request sends Clerk's session token (`getToken()` per request, no refresh logic); a 401 while signed in signs out. After sign-in the start screen calls `GET account/` (links/creates the account), then the profile. Removed: the reset-password link screen, the stored session, the old auth endpoints. The mock backend treats any Clerk sign-in as the demo account. New welcome video (free Pexels clip 27914453, salad being tossed, 720p, 1.8 MB).
8. **Production readiness.** Postgres baseline migration (`DB_TYPE=postgres`), Dockerfile + `docker-compose.yml` (api + postgres), CI running lint, unit and e2e tests against Postgres, structured logging, image storage. (Mail: done 2026-12-13, Resend; needs a verified sender domain for `MAIL_FROM`.) Hosting choice decided then.
   - ✅ 8a (done 2026-12-16): Postgres. Baseline migration generated from the entities plus the food seed (`migrations/postgres/`); timestamps stored as UTC whatever the server's zone (`postgres-utc.ts`, database zone set to UTC by the baseline); `npm run test:e2e:pg` runs every e2e test on Postgres (79 pass). Neon project `young-bar-14055640` (us-east-2, branch `production`) has the schema and 43 foods; local development stays on SQLite (`DB_TYPE=sqlite` in `.env`), production sets `DB_TYPE=postgres`. Neon object storage bucket `uploads` created, not used yet (8b).
   - ✅ 8-pre (done 2026-12-16): scan photos older than 90 days are deleted by a daily job (`ScanPhotoCleanupService`, `@nestjs/schedule`, 03:00 server time). The scan and its foods stay; it just has no photo (`has_image: false`). Planned hosting (free, no card): Render (API) + Neon (Postgres), photos stored shrunk in the database, a cron-job.org ping on `/health` to keep Render awake.

Later, separate from this plan: Google sign-in (dropped for now, 2026-12-12).

## 7. Environment

```
NODE_ENV=development
PORT=3000
DB_TYPE=sqlite                        # postgres in production
DATABASE_FILE=data/nutrilens.db
DATABASE_URL=postgres://…             # production only
JWT_ACCESS_SECRET=…                   # phase 2, at least 32 bytes
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=30d
CORS_ORIGINS=http://localhost:8081
DEFAULT_TIME_ZONE=Africa/Addis_Ababa
UPLOAD_DIR=./uploads                  # phase 6
APP_RESET_URL=nutrilens://reset-password   # phase 2
```

## 8. Decisions

- 2026-12-10: keep `nutrilensback/` as a reference for now, delete later.
- 2026-12-11: `nutrilensback/`, `requirements.txt` and `venv/` deleted (the NestJS backend replaces them).
- 2026-12-10: fix the UTC day bug (section 4).
- 2026-12-10: keep users signed in on web too (phase 7).
- 2026-12-10: build phase by phase, using Nest building blocks (middleware, guards, DTOs, pipes, filters).
- 2026-12-10: TypeORM instead of Prisma (see section 2).
- 2026-12-12: no Google sign-in for now (user's call).
- 2026-12-13: Clerk replaces the API's own sign-in (Google + email); existing accounts are linked by verified email (user's call).
- 2026-12-16: demo data removed (user's call): the app's on-device mock backend (`EXPO_PUBLIC_USE_MOCK`) and the backend's `npm run seed` demo account are deleted. The app always needs the API.
- 2026-12-12: never run `migration:revert` on SQLite for a migration that rebuilds a table: unlike `migration:run`, revert keeps foreign keys on, so dropping the old table cascade-deletes every row that references it. Reverting the Google sign-in migration (which rebuilt `users`) emptied all user data in the dev database.
