import { z } from 'zod';
import {
  type ProductInfo,
  ProductLookup,
  ProductLookupUnavailableError,
} from './product-lookup.js';

const TIMEOUT_MS = 10_000;
const KJ_PER_KCAL = 4.184;

const number = z.coerce
  .number()
  .finite()
  .nonnegative()
  .optional()
  .catch(undefined);
const answer = z.object({
  status: z.coerce.number(),
  product: z
    .object({
      product_name: z.string().optional().catch(undefined),
      product_name_en: z.string().optional().catch(undefined),
      brands: z.string().optional().catch(undefined),
      serving_quantity: number,
      serving_quantity_unit: z.string().optional().catch(undefined),
      nutriments: z
        .object({
          'energy-kcal_100g': number,
          energy_100g: number,
          proteins_100g: number,
          carbohydrates_100g: number,
          fat_100g: number,
        })
        .partial()
        .catch({}),
    })
    .optional(),
});

const round1 = (value: number) => Math.round(value * 10) / 10;
const clean = (text: string | undefined) => text?.trim().replace(/\s+/g, ' ');

/**
 * Open Food Facts (openfoodfacts.org): a free, open database of packaged
 * food. No key; it asks for a User-Agent naming the app, and for at most
 * 100 product reads a minute, which the products cache keeps us well under.
 */
export class OpenFoodFactsLookup extends ProductLookup {
  constructor(
    private readonly baseUrl: string,
    private readonly userAgent: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    super();
  }

  async find(barcode: string): Promise<ProductInfo | null> {
    const url = new URL(`api/v2/product/${barcode}.json`, this.baseUrl);
    url.searchParams.set(
      'fields',
      'product_name,product_name_en,brands,serving_quantity,serving_quantity_unit,nutriments',
    );

    let response: Response;
    try {
      response = await this.fetchFn(url, {
        headers: { 'User-Agent': this.userAgent, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new ProductLookupUnavailableError({ cause: error });
    }
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new ProductLookupUnavailableError({
        cause: new Error(`Open Food Facts answered ${response.status}`),
      });
    }

    const parsed = answer.safeParse(await response.json().catch(() => null));
    if (!parsed.success || parsed.data.status !== 1 || !parsed.data.product) {
      return null;
    }
    const product = parsed.data.product;
    const n = product.nutriments;
    const kcal =
      n['energy-kcal_100g'] ??
      (n.energy_100g !== undefined ? n.energy_100g / KJ_PER_KCAL : undefined);
    const name = clean(product.product_name) || clean(product.product_name_en);
    // Without a name or calories there is nothing honest to log.
    if (!name || kcal === undefined) return null;

    const unit = product.serving_quantity_unit?.toLowerCase();
    const serving =
      product.serving_quantity && (!unit || unit === 'g' || unit === 'ml')
        ? product.serving_quantity
        : null;

    return {
      barcode,
      name: name.slice(0, 100),
      brand: clean(product.brands?.split(',')[0])?.slice(0, 100) || null,
      servingGrams: serving && serving <= 5000 ? Math.round(serving) : null,
      calories: Math.round(kcal),
      protein: round1(n.proteins_100g ?? 0),
      carbs: round1(n.carbohydrates_100g ?? 0),
      fat: round1(n.fat_100g ?? 0),
    };
  }
}
