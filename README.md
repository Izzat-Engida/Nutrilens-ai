# NutriLens

NutriLens is a nutrition app: photograph a meal, confirm what was detected, and log it with calories and macros. It is built for casual trackers and treats Ethiopian food as first-class.

## Current status: frontend only

The app in `app/` (Expo / React Native) runs on its own. It does not talk to any server.

- Every API request is answered by a local mock backend in `app/src/store/mock/mockBackend.ts`. It uses the same routes and response shapes as the real API will, and saves data on the device with AsyncStorage.
- The real backend is being rebuilt in NestJS and is not part of this work yet.

### Demo account

The mock comes with a demo user who has a week of meals and weight history:

- Email: `demo@nutrilens.app`
- Password: `password123`

You can also create new accounts. They are stored only on the device.

### Connecting a real backend later

Replace `mockBaseQuery` in `app/src/store/api/apiSlice.ts` with RTK Query's `fetchBaseQuery` (base URL, auth header, token refresh). The endpoint files in `app/src/store/*/` define the routes and types the backend needs to provide, so screens need no changes as long as those shapes are kept.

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
- `app/src/store/`: Redux store, API endpoints and the mock backend
- `PRODUCT.md`: who the product is for and its principles
