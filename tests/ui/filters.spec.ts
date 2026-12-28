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

  test('a category filter leaves out no product of that category', async ({ homePage, api }) => {
    const pliers = await api.category('pliers');
    // The expected names come from the full list, not from the filter, so a filter that loses products fails here.
    const expected = (await api.allProducts(PRODUCT_LIST_DEFAULTS))
      .filter((product) => product.category.id === pliers.id)
      .map((product) => product.name)
      .sort();
    expect(expected.length, 'pliers in the catalog').toBeGreaterThan(0);

    await homePage.open();
    await homePage.filters.filterByCategory(pliers.name);

    await expect.poll(async () => (await homePage.names()).sort(), 'names on the page').toEqual(expected);
  });
});
