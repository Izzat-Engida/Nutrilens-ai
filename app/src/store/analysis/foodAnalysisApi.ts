import { apiSlice } from '../api/apiSlice';
import type { FoodAnalysis } from '../types';

export const foodAnalysisApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    analyzeFood: builder.mutation<FoodAnalysis, string>({
      // The mock backend only needs the local photo URI. A real server will
      // take the image as multipart/form-data (field "image").
      query: (uri) => ({
        url: '/api/food-analysis/analyze/',
        method: 'POST',
        body: { image_uri: uri },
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
