import type { APIResponse } from '@playwright/test';
import { MessageSchema, ProductPageSchema, ProductSchema, SearchPageSchema, type Product } from '../../src/api/schemas';
import type { ProductQuery } from '../../src/api/toolshop-api';
import { expect, test } from '../../src/fixtures';
import { byAlphabet, wordStartingWith } from '../../src/utils/text';

const UNKNOWN_ID = '01ZZZZZZZZZZZZZZZZZZZZZZZZ';

const sortOrders = [
  { sort: 'price,asc', field: 'price', compare: (a: Product, b: Product) => a.price - b.price },
  { sort: 'price,desc', field: 'price', compare: (a: Product, b: Product) => b.price - a.price },
  { sort: 'name,asc', field: 'name', compare: (a: Product, b: Product) => byAlphabet(a.name, b.name) },
  { sort: 'name,desc', field: 'name', compare: (a: Product, b: Product) => byAlphabet(b.name, a.name) },
] as const;

/** Ids in a fixed order, to compare two lists that hold the same products in a different order. */
const sortedIds = (products: { id: string }[]) => products.map((product) => product.id).sort();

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

  test('the pages together hold every product once', async ({ api }) => {
    const response = await api.getProducts();
    await expect(response).toHaveStatus(200);
    const { total, per_page } = ProductPageSchema.parse(await response.json());
    // With one page only, this test would say nothing about the other pages.
    expect(total, 'number of products').toBeGreaterThan(per_page);

    const ids = sortedIds(await api.allProducts());

    expect(ids, 'products on all pages').toHaveLength(total);
    expect(new Set(ids).size, 'products without repeats').toBe(total);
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

  test('the category filter leaves out no product of that category', async ({ api }) => {
    const pliers = await api.category('pliers');
    // The filter does not take part in the expected list: it comes from the full catalog.
    const expected = (await api.allProducts()).filter((product) => product.category.id === pliers.id);
    expect(expected.length, 'pliers in the catalog').toBeGreaterThan(0);

    const filtered = await api.allProducts({ by_category: pliers.id });

    expect(sortedIds(filtered)).toEqual(sortedIds(expected));
  });

  for (const { sort, field, compare } of sortOrders) {
    test(`sort=${sort} orders the products of all pages by ${field}`, async ({ api }) => {
      const response = await api.getProducts({ sort });
      await expect(response).toHaveStatus(200);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(ProductPageSchema);
      const { per_page } = ProductPageSchema.parse(body);

      const products = await api.allProducts({ sort });

      // With one page only, this test would miss a shop that sorts each page on its own.
      expect(products.length, 'number of products').toBeGreaterThan(per_page);
      expect(products.map((product) => product[field])).toEqual(
        [...products].sort(compare).map((product) => product[field]),
      );
      // A list that lost products can still be in order, so compare it with the list without a sort.
      expect(sortedIds(products), 'the same products as without a sort').toEqual(sortedIds(await api.allProducts()));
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

  test('search leaves out no product with the term in its name', async ({ api }) => {
    const term = 'pliers';
    // The search does not take part in the expected list: it comes from the full catalog.
    const expected = (await api.allProducts()).filter((product) => wordStartingWith(term).test(product.name));
    expect(expected.length, 'matching products in the catalog').toBeGreaterThan(0);

    const found = await api.allSearchResults(term);

    expect(sortedIds(found)).toEqual(sortedIds(expected));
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
