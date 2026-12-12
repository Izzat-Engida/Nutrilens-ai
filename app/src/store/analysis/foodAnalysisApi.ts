import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { apiSlice } from '../api/apiSlice';
import type { FoodAnalysis } from '../types';
import { photoFormData } from './photoUpload';

/**
 * Analysing waits on the AI, which takes 10–20 s and up to 45 s under load
 * (the server's limit), so these requests wait longer than the default 20 s.
 */
const ANALYSIS_TIMEOUT_MS = 60_000;

/** A meal to analyse: a local photo, a description, or both. */
export type AnalyzeFoodArgs = { uri?: string; description?: string };

export const foodAnalysisApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    analyzeFood: builder.mutation<FoodAnalysis, AnalyzeFoodArgs>({
      // With a photo: multipart/form-data (field "image", plus "description").
      // Reading the photo is async, hence queryFn. Without: JSON.
      async queryFn({ uri, description }, _api, _extraOptions, baseQuery) {
        let body: FormData | { description?: string };
        if (uri) {
          try {
            body = await photoFormData(uri, description);
          } catch {
            return { error: { status: 'CUSTOM_ERROR', error: "Couldn't read the photo." } as FetchBaseQueryError };
          }
        } else {
          body = { description };
        }
        const result = await baseQuery({ url: '/api/food-analysis/analyze/', method: 'POST', body, timeout: ANALYSIS_TIMEOUT_MS });
        return result.error ? { error: result.error as FetchBaseQueryError } : { data: result.data as FoodAnalysis };
      },
      invalidatesTags: ['FoodAnalysis'],
    }),
    /** A packaged product by its barcode: a scan with one item, a serving of it. */
    scanBarcode: builder.mutation<FoodAnalysis, string>({
      query: (barcode) => ({
        url: '/api/food-analysis/barcode/',
        method: 'POST',
        body: { barcode },
      }),
      invalidatesTags: ['FoodAnalysis'],
    }),
    /** The same scan again (same photo), with the user's hint. */
    reanalyzeFood: builder.mutation<FoodAnalysis, { id: number; description: string }>({
      query: ({ id, description }) => ({
        url: `/api/food-analysis/${id}/reanalyze/`,
        method: 'POST',
        body: { description },
        timeout: ANALYSIS_TIMEOUT_MS,
      }),
      invalidatesTags: ['FoodAnalysis'],
    }),
    getFoodAnalysisHistory: builder.query<FoodAnalysis[], void>({
      query: () => '/api/food-analysis/history/',
      providesTags: ['FoodAnalysis'],
    }),
    getFoodAnalysis: builder.query<FoodAnalysis, number>({
      query: (id) => `/api/food-analysis/history/${id}/`,
      providesTags: (_result, _error, id) => [{ type: 'FoodAnalysis', id }],
    }),
    /** The foods as the user checked them; nutrition comes back for each. */
    confirmFoodAnalysis: builder.mutation<FoodAnalysis, { id: number; items: { name: string; grams: number }[] }>({
      query: ({ id, items }) => ({
        url: `/api/food-analysis/${id}/confirm/`,
        method: 'POST',
        body: { items },
      }),
      invalidatesTags: ['FoodAnalysis'],
    }),
  }),
});

export const {
  useAnalyzeFoodMutation,
  useReanalyzeFoodMutation,
  useScanBarcodeMutation,
  useGetFoodAnalysisHistoryQuery,
  useGetFoodAnalysisQuery,
  useLazyGetFoodAnalysisQuery,
  useConfirmFoodAnalysisMutation,
} = foodAnalysisApi;
