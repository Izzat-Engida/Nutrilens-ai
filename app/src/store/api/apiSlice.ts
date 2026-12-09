import { createApi, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';
import { logout } from '../auth/authSlice';
import { handleMockRequest } from '../mock/mockBackend';

/**
 * The app currently has no server: every request is answered by the local
 * mock backend (store/mock/mockBackend.ts). When the NestJS API exists, replace
 * this with `fetchBaseQuery({ baseUrl, prepareHeaders })` plus token refresh.
 */
const mockBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api) => {
  const token = (api.getState() as RootState).auth.accessToken;
  const result = await handleMockRequest(args, token);

  if ('error' in result && result.error.status === 401 && token) {
    api.dispatch(logout());
  }
  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: mockBaseQuery,
  tagTypes: [
    'Account',
    'Profile',
    'Nutrition',
    'Meals',
    'Tracking',
    'Recommendations',
    'FoodAnalysis',
  ],
  endpoints: () => ({}),
});
