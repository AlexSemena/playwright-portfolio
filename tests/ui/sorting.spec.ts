import type { SortOrder } from '../../src/api/toolshop-api';
import type { SortLabel } from '../../src/components/filters.component';
import { expect, test } from '../../src/fixtures';
import { PRODUCT_LIST_DEFAULTS } from '../../src/pages/home.page';

const sortOptions: { label: SortLabel; sort: SortOrder }[] = [
  { label: 'Name (A - Z)', sort: 'name,asc' },
  { label: 'Name (Z - A)', sort: 'name,desc' },
  { label: 'Price (Low - High)', sort: 'price,asc' },
  { label: 'Price (High - Low)', sort: 'price,desc' },
];

const isAscending = (values: number[]) => values.every((value, i) => i === 0 || values[i - 1] <= value);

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

    await expect.poll(async () => isAscending(await homePage.prices()), { message: 'prices go up' }).toBe(true);
  });
});
