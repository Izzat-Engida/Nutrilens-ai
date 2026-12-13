/** A product's label, nutrition per 100 g. */
export interface ProductInfo {
  barcode: string;
  name: string;
  brand: string | null;
  servingGrams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * Finds a packaged product by its barcode. Resolves to null when the product
 * isn't known or has no usable nutrition; throws ProductLookupUnavailableError
 * when the database can't be reached.
 */
export abstract class ProductLookup {
  abstract find(barcode: string): Promise<ProductInfo | null>;
}

/** The product database didn't answer (down, slow, or rate limited): try again shortly. */
export class ProductLookupUnavailableError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('The product database is unavailable.', options);
    this.name = 'ProductLookupUnavailableError';
  }
}
