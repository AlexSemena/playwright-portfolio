import type { APIResponse } from '@playwright/test';
import { MessageSchema, ProductPageSchema, ProductSchema, SearchPageSchema } from '../../src/api/schemas';
import type { ProductQuery } from '../../src/api/toolshop-api';
import { expect, test } from '../../src/fixtures';

const UNKNOWN_ID = '01ZZZZZZZZZZZZZZZZZZZZZZZZ';

const priceOrders = [
  { sort: 'price,asc', compare: (a: number, b: number) => a - b },
  { sort: 'price,desc', compare: (a: number, b: number) => b - a },
] as const;

async function productIds(response: APIResponse): Promise<string[]> {
  return ProductPageSchema.parse(await response.json()).data.map((product) => product.id);
}

test.describe('Products API', { tag: '@api' }, () => {
  test('GET /products returns the first page', { tag: '@smoke' }, async ({ api }) => {
    const response = await api.getProducts();

    await expect(response).toHaveStatus(200);
    expect(response.headers()['content-type']).toContain('application/json');
    expect(response.headers()['access-control-allow-origin']).toBe('*');

    const body: unknown = await response.json();
    expect(body).toMatchSchema(ProductPageSchema);

    const page = ProductPageSchema.parse(body);
    expect(page.current_page).toBe(1);
    expect(page.data.length).toBeGreaterThan(0);
    expect(page.data.length).toBeLessThanOrEqual(page.per_page);
    expect(page.last_page).toBe(Math.ceil(page.total / page.per_page));
    expect([page.from, page.to]).toEqual([1, page.data.length]);
  });

  test('pages do not repeat products', async ({ api }) => {
    const [first, second] = await Promise.all([api.products({ page: 1 }), api.products({ page: 2 })]);
    const firstPageIds = new Set(first.map((product) => product.id));

    expect(second.filter((product) => firstPageIds.has(product.id))).toEqual([]);
  });

  test('a page after the last one is empty', async ({ api }) => {
    const response = await api.getProducts({ page: 999 });

    await expect(response).toHaveStatus(200);
    const page = ProductPageSchema.parse(await response.json());
    expect(page.data).toEqual([]);
    expect([page.from, page.to]).toEqual([null, null]);
  });

  test('GET /products/{id} returns the same product as the list', async ({ api }) => {
    const [listed] = await api.products();

    const response = await api.getProduct(listed.id);

    await expect(response).toHaveStatus(200);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(ProductSchema);
    expect(body).toMatchObject(listed);
  });

  test('an unknown product id returns 404 with a message', async ({ api }) => {
    const response = await api.getProduct(UNKNOWN_ID);

    await expect(response).toHaveStatus(404);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(MessageSchema);
    expect(body).toEqual({ message: 'Requested item not found' });
  });

  test('the category filter returns only products of that category', async ({ api }) => {
    const pliers = await api.category('pliers');

    const products = await api.products({ by_category: pliers.id });

    expect(products.length).toBeGreaterThan(0);
    expect(products.filter((product) => product.category.id !== pliers.id)).toEqual([]);
  });

  for (const { sort, compare } of priceOrders) {
    test(`sort=${sort} orders products by price`, async ({ api }) => {
      const prices = (await api.products({ sort })).map((product) => product.price);

      // An empty list is always "in order", so first check that there is something to sort.
      expect(prices.length, 'number of prices').toBeGreaterThan(1);
      expect(prices).toEqual([...prices].sort(compare));
    });
  }

  test('search returns only products whose name matches', async ({ api }) => {
    const response = await api.searchProducts('pliers');

    await expect(response).toHaveStatus(200);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(SearchPageSchema);

    const names = SearchPageSchema.parse(body).data.map((product) => product.name);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => !/pliers/i.test(name))).toEqual([]);
  });

  test('GET and QUERY return the same products for the same filters', async ({ api }) => {
    // The shop UI sends its filters in a JSON body with the HTTP QUERY method.
    // Both forms must give the same result.
    const pliers = await api.category('pliers');
    const query: ProductQuery = { by_category: pliers.id, sort: 'price,desc' };

    const [viaGet, viaQuery] = await Promise.all([api.getProducts(query), api.queryProducts(query)]);

    await expect(viaGet).toHaveStatus(200);
    await expect(viaQuery).toHaveStatus(200);
    expect(await productIds(viaQuery)).toEqual(await productIds(viaGet));
  });
});
