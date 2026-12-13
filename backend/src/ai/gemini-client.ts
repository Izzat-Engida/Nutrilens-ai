import { GoogleGenAI } from '@google/genai';

/**
 * A Gemini client that tries once and gives up after `timeoutMs`. The SDK's
 * own retries (5 by default) could keep a user waiting minutes on the free
 * tier; failing fast lets each caller fall back or ask the user to retry.
 */
export const createGeminiClient = (apiKey: string, timeoutMs: number) =>
  new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: timeoutMs, retryOptions: { attempts: 1 } },
  });
