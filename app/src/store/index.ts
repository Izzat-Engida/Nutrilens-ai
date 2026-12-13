import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import authReducer, { logout, setSignedIn } from './auth/authSlice';
import { apiSlice } from './api/apiSlice';
import onboardingReducer from './onboarding/onboardingSlice';
import './auth/authApi';
import './onboarding/profileApi';
import './nutrition/nutritionApi';
import './meals/mealsApi';
import './tracking/trackingApi';
import './recommendations/recommendationsApi';
import './analysis/foodAnalysisApi';

const authListeners = createListenerMiddleware();

// Drop every cached response on sign-out, so the next account never sees this one's data.
const resetApi = (listenerApi: { dispatch: (action: unknown) => unknown }) => {
  listenerApi.dispatch(apiSlice.util.resetApiState());
};
authListeners.startListening({ actionCreator: logout, effect: (_action, listenerApi) => resetApi(listenerApi) });
authListeners.startListening({
  actionCreator: setSignedIn,
  effect: (action, listenerApi) => {
    if (!action.payload) resetApi(listenerApi);
  },
});

export const store = configureStore({
  reducer: {
    auth: authReducer,
    onboarding: onboardingReducer,
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .prepend(authListeners.middleware)
      .concat(apiSlice.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
