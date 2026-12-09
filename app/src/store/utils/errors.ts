/** Status of an RTK Query error, or undefined. */
export const errorStatus = (error: unknown): number | string | undefined =>
  typeof error === 'object' && error !== null && 'status' in error
    ? (error as { status: number | string }).status
    : undefined;

const firstServerMessage = (error: unknown): string | undefined => {
  if (typeof error !== 'object' || error === null || !('data' in error)) return undefined;
  const data = (error as { data: unknown }).data;
  if (typeof data === 'string') return undefined;
  if (typeof data !== 'object' || data === null) return undefined;
  for (const value of Object.values(data as Record<string, unknown>)) {
    if (typeof value === 'string' && value.trim()) return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  }
  return undefined;
};

export const isNetworkError = (error: unknown) => {
  const status = errorStatus(error);
  return status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR';
};

/**
 * Plain-language message for an API error: network problems get a network
 * message, validation errors show the server's first message, everything else
 * falls back to the caller's wording.
 */
export const describeApiError = (error: unknown, fallback: string) => {
  if (isNetworkError(error)) return "Can't reach NutriLens. Check your internet connection and try again.";
  const status = errorStatus(error);
  if (status === 400) return firstServerMessage(error) ?? fallback;
  if (typeof status === 'number' && status >= 500) return 'NutriLens is having trouble right now. Try again in a minute.';
  return fallback;
};
