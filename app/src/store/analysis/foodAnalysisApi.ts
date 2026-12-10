import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { apiSlice } from '../api/apiSlice';
import type { FoodAnalysis } from '../types';
import { photoFormData } from './photoUpload';

export const foodAnalysisApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    analyzeFood: builder.mutation<FoodAnalysis, string>({
      // Takes the local photo URI and uploads the photo as multipart/form-data
      // (field "image"). Reading the photo is async, hence queryFn.
      async queryFn(uri, _api, _extraOptions, baseQuery) {
        let body: FormData;
        try {
          body = await photoFormData(uri);
        } catch {
          return { error: { status: 'CUSTOM_ERROR', error: "Couldn't read the photo." } as FetchBaseQueryError };
        }
        const result = await baseQuery({ url: '/api/food-analysis/analyze/', method: 'POST', body });
        return result.error ? { error: result.error as FetchBaseQueryError } : { data: result.data as FoodAnalysis };
      },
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
    confirmFoodAnalysis: builder.mutation<
      FoodAnalysis,
      { id: number; detected_food?: string; estimated_portion_grams?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/food-analysis/${id}/confirm/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FoodAnalysis'],
    }),
  }),
});

export const {
  useAnalyzeFoodMutation,
  useGetFoodAnalysisHistoryQuery,
  useGetFoodAnalysisQuery,
  useConfirmFoodAnalysisMutation,
} = foodAnalysisApi;
