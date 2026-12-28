import type { SortOrder } from '../../src/api/toolshop-api';
import type { SortLabel } from '../../src/components/filters.component';
import { expect, test } from '../../src/fixtures';
import { PRODUCT_LIST_DEFAULTS } from '../../src/pages/home.page';
import { byAlphabet } from '../../src/utils/text';

const sortOptions: { label: SortLabel; sort: SortOrder }[] = [
  { label: 'Name (A - Z)', sort: 'name,asc' },
  { label: 'Name (Z - A)', sort: 'name,desc' },
  { label: 'Price (Low - High)', sort: 'price,asc' },
  { label: 'Price (High - Low)', sort: 'price,desc' },
];

const nameOrders: { label: SortLabel; order: string; compare: (a: string, b: string) => number }[] = [
  { label: 'Name (A - Z)', order: 'alphabetical order', compare: byAlphabet },
  { label: 'Name (Z - A)', order: 'reverse alphabetical order', compare: (a, b) => byAlphabet(b, a) },
];

test.describe('Sorting', { tag: '@ui' }, () => {
  for (const { label, sort } of sortOptions) {
    test(`"${label}" shows the products in the same order as the API`, async ({ homePage, api }) => {
      const expected = (await api.products({ ...PRODUCT_LIST_DEFAULTS, sort })).map((product) => product.name);

      await homePage.open();
      await homePage.filters.sortBy(label);

      await expect(homePage.productNames).toHaveText(expected);
    });
  }

  test('"Price (Low - High)" puts the cheapest products first', async ({ homePage }) => {
    // This check does not use the API, so it also catches a bug that the API and the UI share.
    await homePage.open();
    await homePage.filters.sortBy('Price (Low - High)');

    await expect(async () => {
      const prices = await homePage.prices();
      // An empty list is always "in order", so first check that there is something to sort.
      expect(prices.length, 'number of prices on the page').toBeGreaterThan(1);
      expect(prices, 'prices go up').toEqual([...prices].sort((a, b) => a - b));
    }).toPass({ timeout: 10_000 });
  });

  for (const { label, order, compare } of nameOrders) {
    test(`"${label}" puts the names in ${order}`, async ({ homePage }) => {
      // Like the price check above, this one does not use the API.
      await homePage.open();
      await homePage.filters.sortBy(label);

      await expect(async () => {
        const names = await homePage.names();
        expect(names.length, 'number of names on the page').toBeGreaterThan(1);
        expect(names, order).toEqual([...names].sort(compare));
      }).toPass({ timeout: 10_000 });
    });
  }
});
