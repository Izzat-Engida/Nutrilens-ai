import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';
import { logout, setCredentials } from '../auth/authSlice';
import { handleMockRequest } from '../mock/mockBackend';
import { API_URL, USE_MOCK, deviceTimeZone } from './config';

type BaseQuery = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>;

/** Requests to the API, with the user's token and time zone. */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  timeout: 20_000,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const timeZone = deviceTimeZone();
    if (timeZone) headers.set('X-Timezone', timeZone);
    return headers;
  },
});

const REFRESH_URL = '/api/accounts/token/refresh/';

/**
 * One refresh at a time: refresh tokens are single use, so requests that hit
 * a 401 together must share one refresh (a second one would count as reuse
 * and sign the user out everywhere).
 */
let refreshing: Promise<'refreshed' | 'rejected' | 'offline'> | null = null;

const refreshTokens = (api: Parameters<BaseQuery>[1], extraOptions: object) => {
  refreshing ??= (async () => {
    const { refreshToken, user } = (api.getState() as RootState).auth;
    if (!refreshToken || !user) return 'rejected';
    const result = await rawBaseQuery(
      { url: REFRESH_URL, method: 'POST', body: { refresh: refreshToken } },
      api,
      extraOptions,
    );
    if ('data' in result && result.data) {
      const { access, refresh } = result.data as { access: string; refresh: string };
      api.dispatch(setCredentials({ accessToken: access, refreshToken: refresh, user }));
      return 'refreshed';
    }
    const status = result.error?.status;
    return status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR' ? 'offline' : 'rejected';
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

/**
 * On a 401 with a signed-in user: refresh the access token once and retry.
 * If the refresh is refused (expired, revoked, reused), sign out. If the
 * network is down, keep the session and return the original error.
 */
const baseQueryWithReauth: BaseQuery = async (args, api, extraOptions) => {
  const sentToken = (api.getState() as RootState).auth.accessToken;
  let result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status !== 401 || !sentToken) return result;

  // Another request may already have refreshed while this one was in flight.
  const current = (api.getState() as RootState).auth.accessToken;
  const outcome = current && current !== sentToken ? 'refreshed' : await refreshTokens(api, extraOptions);

  if (outcome === 'refreshed') {
    result = await rawBaseQuery(args, api, extraOptions);
  } else if (outcome === 'rejected') {
    api.dispatch(logout());
  }
  return result;
};

/** The on-device mock (EXPO_PUBLIC_USE_MOCK=1). */
const mockBaseQuery: BaseQuery = async (args, api) => {
  const token = (api.getState() as RootState).auth.accessToken;
  const result = await handleMockRequest(args, token);
  if ('error' in result && result.error.status === 401 && token) {
    api.dispatch(logout());
  }
  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: USE_MOCK ? mockBaseQuery : baseQueryWithReauth,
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
