import { expect, test } from '../../src/fixtures';
import { PRODUCT_LIST_DEFAULTS } from '../../src/pages/home.page';

test.describe('Filters', { tag: '@ui' }, () => {
  test('a category filter shows the products of that category', async ({ homePage, api }) => {
    const pliers = await api.category('pliers');
    const expected = (await api.products({ ...PRODUCT_LIST_DEFAULTS, by_category: pliers.id })).map(
      (product) => product.name,
    );

    await homePage.open();
    await homePage.filters.filterByCategory(pliers.name);

    await expect(homePage.productNames).toHaveText(expected);
  });
});
