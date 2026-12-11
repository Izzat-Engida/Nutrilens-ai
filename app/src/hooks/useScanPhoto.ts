import { useMemo } from 'react';
import type { ImageSource } from 'expo-image';
import { API_URL } from '@/store/api/config';
import { useAppSelector } from '@/store/hooks';

/**
 * A past scan's photo from the API, with the sign-in token: the photo route
 * only answers its owner, and expo-image sends the headers on phone and web.
 * Undefined when the scan has no photo.
 */
export const useScanPhoto = (id: number | undefined, hasImage: boolean | undefined): ImageSource | undefined => {
  const token = useAppSelector((state) => state.auth.accessToken);
  return useMemo(
    () =>
      id && hasImage && token
        ? { uri: `${API_URL}/api/food-analysis/${id}/image/`, headers: { Authorization: `Bearer ${token}` }, cacheKey: `scan-${id}` }
        : undefined,
    [id, hasImage, token],
  );
};
