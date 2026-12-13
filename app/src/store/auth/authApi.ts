import { apiSlice } from '../api/apiSlice';
import type { User } from '../auth/authSlice';

/** Only the name: the email is the Clerk sign-in email and can't be changed here. */
interface AccountUpdateRequest {
  full_name?: string;
}

interface AccountUpdateResponse {
  message: string;
  user: {
    id: number;
    full_name: string;
    email: string;
  };
}

/**
 * The signed-in account. Sign-in itself is Clerk's (Google or an email
 * code); the first `getAccount` after it links or creates the NutriLens
 * account on the server.
 */
export const authApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAccount: builder.query<{ user: User }, void>({
      query: () => '/api/accounts/account/',
      providesTags: ['Account'],
    }),
    updateAccount: builder.mutation<AccountUpdateResponse, AccountUpdateRequest>({
      query: (body) => ({
        url: '/api/accounts/account/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Account'],
    }),
    /** Deletes the account and its Clerk user on the server. */
    deleteAccount: builder.mutation<void, void>({
      query: () => ({
        url: '/api/accounts/account/',
        method: 'DELETE',
      }),
    }),
  }),
});

export const { useGetAccountQuery, useLazyGetAccountQuery, useUpdateAccountMutation, useDeleteAccountMutation } = authApi;
