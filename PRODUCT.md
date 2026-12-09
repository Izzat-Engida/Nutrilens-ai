# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

Casual trackers: everyday people who want a rough, honest picture of what they eat without tedious logging. They open the app at mealtimes, often one-handed with food in front of them, and want to be done in seconds. Many eat Ethiopian food day to day.

## Product Purpose

NutriLens lets someone photograph a meal, confirm what was detected, and log it with calories and macros, then see how the day is going against a personal goal. Where possible it adds AI insights and meal suggestions based on their logs and remaining macros. Success is a user who keeps logging most meals because it costs almost no effort.

## Positioning

Photo-first logging that works for Ethiopian food (injera, shiro, tibs, kitfo, firfir, and similar dishes) that global trackers built on Western food databases miss, with AI insights on top.

## Operating Context

- Primary loop: open app → Scan tab → photograph plate → review detected foods and portions → pick meal type → save → see updated daily totals on Home.
- Fallback: manual logging (Meals → Log a meal) when a scan fails or for packaged food.
- Onboarding collects goal, sex, age, height, weight, activity level, target weight and pace to compute calorie and macro goals.
- Insights and recommendations are generated on demand from meals, weight history and remaining macros.

## Capabilities and Constraints

- Expo / React Native app (`app/`), Android first; iOS and web builds exist but are secondary. Portrait only.
- Frontend only for now: the app runs against a local mock backend (`app/src/store/mock/mockBackend.ts`). The real backend will be rebuilt in NestJS later; until then no work touches a server.
- Food recognition is simulated by the mock. Real recognition of Ethiopian dishes is open work for the future backend, not current capability. Nutrition comes from the in-app per-100g table (`app/src/store/utils/foodNutrition.ts`).
- Barcode scanning is detected by the camera but not yet wired to a product lookup.
- Google sign-in button exists in the UI but is not implemented.
- Units: metric (kg, cm, g, kcal) is what the app currently uses.

## Brand Commitments

- Name: NutriLens, everywhere (decided 2026-12-09; not "NutriLens AI"). AI is a feature, not the name.
- Copy only claims what the app does today; planned features are not advertised.

## Evidence on Hand

No real users, testimonials, accuracy figures or nutrition database exist yet. Do not invent accuracy claims, user counts or reviews.

## Product Principles

1. Logging a meal must feel faster than skipping it.
2. Estimates are honest: show uncertainty and let people correct it, rather than presenting guesses as facts.
3. Ethiopian meals are first-class, never an edge case.
4. AI is a helper, not the headline: insights must be specific and actionable, or stay out of the way.
5. Calm, not clinical: casual trackers should never feel judged by their numbers.
