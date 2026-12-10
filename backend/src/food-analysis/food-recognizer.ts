export interface RecognizedFood {
  /** A food name, ideally one in the food table. */
  label: string;
  /** 0–1 */
  confidence: number;
}

/**
 * Turns a meal photo into likely foods, best first. Injected by this abstract
 * class so the stand-in can be replaced by a real model (plan: later phase)
 * without touching the rest of the scan flow.
 */
export abstract class FoodRecognizer {
  abstract recognize(image: Buffer): Promise<RecognizedFood[]>;
}
