import { type ProductInfo, ProductLookup } from './product-lookup.js';

/** A few made-up products, for tests: no network. */
export const STAND_IN_PRODUCTS: ProductInfo[] = [
  {
    barcode: '6161100600013',
    name: 'Sparkling water',
    brand: 'Ambo',
    servingGrams: 500,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  },
  {
    barcode: '5000159484695',
    name: 'Chocolate bar',
    brand: null,
    servingGrams: null,
    calories: 520,
    protein: 6.5,
    carbs: 58,
    fat: 28,
  },
];

export class StandInProductLookup extends ProductLookup {
  find(barcode: string) {
    return Promise.resolve(
      STAND_IN_PRODUCTS.find((product) => product.barcode === barcode) ?? null,
    );
  }
}
