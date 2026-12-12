import { apiSlice } from '../api/apiSlice';
import type { Recommendation } from '../types';

/** Tips are written by AI on the server, which waits up to 20 s before using its rule-based tips. */
const GENERATE_TIMEOUT_MS = 40_000;

export const recommendationsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getRecommendations: builder.query<Recommendation[], void>({
      query: () => '/api/recommendations/',
      providesTags: ['Recommendations'],
    }),
    generateRecommendations: builder.mutation<Recommendation[], void>({
      query: () => ({
        url: '/api/recommendations/generate/',
        method: 'POST',
        timeout: GENERATE_TIMEOUT_MS,
      }),
      invalidatesTags: ['Recommendations'],
    }),
    markRecommendationRead: builder.mutation<Recommendation, { id: number; is_read?: boolean }>({
      query: ({ id, is_read = true }) => ({
        url: `/api/recommendations/${id}/read/`,
        method: 'PATCH',
        body: { is_read },
      }),
      invalidatesTags: ['Recommendations'],
    }),
  }),
});

export const {
  useGetRecommendationsQuery,
  useGenerateRecommendationsMutation,
  useMarkRecommendationReadMutation,
} = recommendationsApi;
