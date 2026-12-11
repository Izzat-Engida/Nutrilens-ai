/** What the user gave: a photo, a description, or both. */
export interface MealInput {
  image: { bytes: Buffer; mimeType: string } | null;
  /** The user's own words: "lentil soup, one big bowl". */
  description: string | null;
}

export interface Nutrition {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
}

/** One food on the plate, with its estimated portion and nutrition. */
export interface RecognizedItem {
  name: string;
  /** 0–1 */
  confidence: number;
  grams: number;
  /** The recogniser's estimate for `grams`; replaced by the food table's when the food is in it. */
  nutrition: Nutrition;
  /** Other foods it could be, most likely first. */
  alternatives: string[];
}

/**
 * Turns a meal photo and/or description into the foods in it. An empty list
 * means nothing was recognised. Injected by this abstract class, so the
 * module picks the implementation (Gemini, or the stand-in without a key).
 */
export abstract class FoodRecognizer {
  abstract recognize(input: MealInput): Promise<RecognizedItem[]>;
}

/** The recogniser is over its rate limit (e.g. Gemini's free tier): try again shortly. */
export class RecognizerBusyError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('The food recogniser is busy.', options);
    this.name = 'RecognizerBusyError';
  }
}
