/** "Chicken_Wings " → "chicken wings": how names, aliases and searches are compared (same as the app). */
export const normalizeFoodName = (value: string) =>
  value.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Escapes LIKE wildcards so a search for "100%" matches the text "100%". */
export const escapeLike = (value: string) =>
  value.replace(/[\\%_]/g, (c) => `\\${c}`);
