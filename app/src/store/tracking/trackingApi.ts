import { apiSlice } from '../api/apiSlice';
import type { WaterDay, WeightEntry, WeightProgress } from '../types';

const MAX_DAY_ML = 10_000;

export const trackingApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getWeightEntries: builder.query<WeightEntry[], void>({
      query: () => '/api/tracking/weight/',
      providesTags: ['Tracking'],
    }),
    getWeightProgress: builder.query<WeightProgress, void>({
      query: () => '/api/tracking/progress/',
      providesTags: ['Tracking'],
    }),
    createWeightEntry: builder.mutation<WeightEntry, { weight_kg: number; date?: string }>({
      query: (body) => ({
        url: '/api/tracking/weight/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Tracking', 'Recommendations', 'Profile', 'Water'],
    }),
    updateWeightEntry: builder.mutation<WeightEntry, { id: number; weight_kg?: number; date?: string }>({
      query: ({ id, ...body }) => ({
        url: `/api/tracking/weight/${id}/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Tracking', 'Recommendations'],
    }),
    /** Today's water, in the user's local day. */
    getWaterToday: builder.query<WaterDay, void>({
      query: () => '/api/tracking/water/',
      providesTags: ['Water'],
    }),
    /** One entry per day, oldest first (last 7 days by default). */
    getWaterHistory: builder.query<WaterDay[], { from?: string; to?: string }>({
      query: (params) => ({ url: '/api/tracking/water/history/', params }),
      providesTags: ['Water'],
    }),
    /**
     * Adds a glass (or, negative, takes one back). The total changes on screen
     * at once and is put back if the server refuses, so taps feel instant.
     */
    addWater: builder.mutation<WaterDay, number>({
      query: (amount_ml) => ({ url: '/api/tracking/water/', method: 'POST', body: { amount_ml } }),
      async onQueryStarted(amount, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          trackingApi.util.updateQueryData('getWaterToday', undefined, (day) => {
            day.total_ml = Math.min(MAX_DAY_ML, Math.max(0, day.total_ml + amount));
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(trackingApi.util.upsertQueryData('getWaterToday', undefined, data));
        } catch {
          patch.undo();
        }
      },
    }),
    deleteWeightEntry: builder.mutation<void, number>({
      query: (id) => ({
        url: `/api/tracking/weight/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Tracking', 'Recommendations'],
    }),
  }),
});

export const {
  useGetWeightEntriesQuery,
  useGetWeightProgressQuery,
  useCreateWeightEntryMutation,
  useUpdateWeightEntryMutation,
  useDeleteWeightEntryMutation,
  useGetWaterTodayQuery,
  useGetWaterHistoryQuery,
  useAddWaterMutation,
} = trackingApi;
