# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

Casual trackers: everyday people who want a rough, honest picture of what they eat without tedious logging. They open the app at mealtimes, often one-handed with food in front of them, and want to be done in seconds.

## Product Purpose

NutriLens lets someone photograph a meal (or describe it, or scan a packaged food's barcode), confirm what was detected, and log it with calories and macros, then see how the day is going against a personal goal. It adds AI-written tips based on their own logs, weigh-ins and remaining macros. Success is a user who keeps logging most meals because it costs almost no effort.

## Positioning

Photo-first logging for any cuisine (or a typed description, or a barcode), fast enough to keep up with every meal, with AI insights on top. Not positioned around one cuisine (decided 2026-12-13); the food table still includes Ethiopian dishes.

## Operating Context

- Primary loop: open app → Scan tab → photograph plate → review detected foods and portions → pick meal type → save → see updated daily totals on Home.
- Other ways in from the same camera: describe the meal in words, or point at a packaged food's barcode.
- Fallback: manual logging (Meals → Log a meal) when a scan fails, or retry a scan with a hint.
- Onboarding collects goal, sex, age, height, weight, activity level, target weight and pace to compute calorie and macro goals.
- Insights tips are generated on demand from meals, weight history and remaining macros.
- Water is tracked per day against a goal from body weight (or one the user sets).

## Capabilities and Constraints

- Expo / React Native app (`app/`), Android first; iOS and web builds exist but are secondary. Portrait only.
- NestJS API (`backend/`): SQLite in development, PostgreSQL planned for production (not deployed yet). The app's on-device mock (`EXPO_PUBLIC_USE_MOCK=1`) is for UI work without a server.
- Meal recognition: Google Gemini (free tier) from a photo and/or a description, any cuisine, several foods per meal. It is slow (about 5–20 s) and sometimes busy; the app says so and offers a retry. Foods in the in-app table (`foodNutrition.ts`, Ethiopian dishes included) use the table's nutrition; anything else is shown as an "AI estimate".
- Barcodes: packaged food is looked up in Open Food Facts (free, crowd-sourced); the label's nutrition is used for the portion. Unknown products fall back to describing the food. Coverage of Ethiopian packaged products is thin.
- Insights tips are written by Gemini from the user's own data, with rule-based tips whenever the AI is unavailable.
- Past days are measured against the targets the user had on that day, not today's.
- Sign-in: through Clerk, with Google or email and password. Signing up with email confirms the address with a 6-digit code. The welcome screen ends on Continue with Google, with email as the quieter option.
- Units: metric (kg, cm, g, kcal) is what the app currently uses.

## Brand Commitments

- Name: NutriLens, everywhere (decided 2026-12-09; not "NutriLens AI"). AI is a feature, not the name.
- Copy only claims what the app does today; planned features are not advertised.

## Evidence on Hand

No real users, testimonials or accuracy figures exist yet. Nutrition comes from a small in-app food table, AI estimates and Open Food Facts labels, not a verified database. Do not invent accuracy claims, user counts or reviews.

## Product Principles

1. Logging a meal must feel faster than skipping it.
2. Estimates are honest: show uncertainty and let people correct it, rather than presenting guesses as facts.
3. AI is a helper, not the headline: insights must be specific and actionable, or stay out of the way.
4. Calm, not clinical: casual trackers should never feel judged by their numbers.
