import { OpenFoodFactsLookup } from './open-food-facts.lookup.js';
import { ProductLookupUnavailableError } from './product-lookup.js';

const answering = (status: number, body: unknown) =>
  vi.fn(
    async (_url: URL, _init?: RequestInit) =>
      new Response(JSON.stringify(body), { status }),
  );

const lookup = (fetchFn: ReturnType<typeof answering>) =>
  new OpenFoodFactsLookup(
    'https://off.test/',
    'NutriLens/test',
    fetchFn as unknown as typeof fetch,
  );

describe('OpenFoodFactsLookup', () => {
  it('reads name, brand, serving and nutrition per 100 g', async () => {
    const fetchFn = answering(200, {
      status: 1,
      product: {
        product_name: '  Digestive   biscuits ',
        brands: 'McVitie’s, Pladis',
        serving_quantity: '14.7',
        serving_quantity_unit: 'g',
        nutriments: {
          'energy-kcal_100g': 478.6,
          proteins_100g: 7.14,
          carbohydrates_100g: 62.3,
          fat_100g: 20.9,
        },
      },
    });
    await expect(lookup(fetchFn).find('5000168001142')).resolves.toEqual({
      barcode: '5000168001142',
      name: 'Digestive biscuits',
      brand: 'McVitie’s',
      servingGrams: 15,
      calories: 479,
      protein: 7.1,
      carbs: 62.3,
      fat: 20.9,
    });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url.href).toMatch(
      /^https:\/\/off\.test\/api\/v2\/product\/5000168001142\.json\?fields=/,
    );
    expect(new Headers(init?.headers).get('User-Agent')).toBe('NutriLens/test');
  });

  it('works out kcal from kJ, and leaves out servings not in grams', async () => {
    const fetchFn = answering(200, {
      status: 1,
      product: {
        product_name: 'Olive oil',
        serving_quantity: 1,
        serving_quantity_unit: 'tbsp',
        nutriments: { energy_100g: 3700 },
      },
    });
    await expect(lookup(fetchFn).find('12345678')).resolves.toMatchObject({
      brand: null,
      servingGrams: null,
      calories: 884,
      protein: 0,
    });
  });

  it.each([
    ['unknown product', 404, { status: 0 }],
    ['status 0', 200, { status: 0, status_verbose: 'product not found' }],
    ['no calories', 200, { status: 1, product: { product_name: 'Mystery' } }],
    [
      'no name',
      200,
      { status: 1, product: { nutriments: { 'energy-kcal_100g': 100 } } },
    ],
  ])('finds nothing for %s', async (_, status, body) => {
    await expect(
      lookup(answering(status, body)).find('12345678'),
    ).resolves.toBeNull();
  });

  it('reports the database as unavailable when it errors or can’t be reached', async () => {
    await expect(
      lookup(answering(503, {})).find('12345678'),
    ).rejects.toBeInstanceOf(ProductLookupUnavailableError);
    const offline = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    await expect(
      lookup(offline as unknown as ReturnType<typeof answering>).find(
        '12345678',
      ),
    ).rejects.toBeInstanceOf(ProductLookupUnavailableError);
  });
});
