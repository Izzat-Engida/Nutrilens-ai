import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';
import { logout } from '../auth/authSlice';
import { handleMockRequest, MOCK_SIGNED_IN_TOKEN } from '../mock/mockBackend';
import { API_URL, USE_MOCK, deviceTimeZone } from './config';
import { clerkSignOut, getApiToken } from '../../auth/clerk';

type BaseQuery = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>;

/** Requests to the API, with the Clerk session token and the user's time zone. */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  timeout: 20_000,
  prepareHeaders: async (headers) => {
    const token = await getApiToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const timeZone = deviceTimeZone();
    if (timeZone) headers.set('X-Timezone', timeZone);
    return headers;
  },
});

/**
 * Clerk renews its token on its own, so a 401 while signed in means the API
 * won't accept this account (deleted, or its email isn't verified): sign out.
 * Network errors keep the session.
 */
const baseQueryWithSignOut: BaseQuery = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401 && (api.getState() as RootState).auth.signedIn) {
    await clerkSignOut();
    api.dispatch(logout());
  }
  return result;
};

/** The on-device mock (EXPO_PUBLIC_USE_MOCK=1): any Clerk sign-in is the demo account. */
const mockBaseQuery: BaseQuery = async (args, api) => {
  const signedIn = (api.getState() as RootState).auth.signedIn;
  return handleMockRequest(args, signedIn ? MOCK_SIGNED_IN_TOKEN : null);
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: USE_MOCK ? mockBaseQuery : baseQueryWithSignOut,
  tagTypes: [
    'Account',
    'Profile',
    'Nutrition',
    'Meals',
    'Tracking',
    'Recommendations',
    'FoodAnalysis',
    'Water',
  ],
  endpoints: () => ({}),
});
