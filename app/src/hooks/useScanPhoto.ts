import { useEffect, useState } from 'react';
import type { ImageSource } from 'expo-image';
import { getApiToken } from '@/auth/clerk';
import { API_URL } from '@/store/api/config';

/**
 * A past scan's photo from the API, with the sign-in token: the photo route
 * only answers its owner, and expo-image sends the headers on phone and web.
 * Undefined when the scan has no photo (or until the token is ready).
 */
export const useScanPhoto = (id: number | undefined, hasImage: boolean | undefined): ImageSource | undefined => {
  // The token arrives asynchronously; keep it with the scan it was fetched for.
  const [loaded, setLoaded] = useState<{ id: number; token: string } | null>(null);

  useEffect(() => {
    if (!id || !hasImage) return;
    let active = true;
    void getApiToken().then((token) => {
      if (active && token) setLoaded({ id, token });
    });
    return () => {
      active = false;
    };
  }, [id, hasImage]);

  if (!id || !hasImage || loaded?.id !== id) return undefined;
  return {
    uri: `${API_URL}/api/food-analysis/${id}/image/`,
    headers: { Authorization: `Bearer ${loaded.token}` },
    cacheKey: `scan-${id}`,
  };
};
