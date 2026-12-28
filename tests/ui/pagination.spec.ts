import { expect, test } from '../../src/fixtures';
import { PRODUCT_LIST_DEFAULTS } from '../../src/pages/home.page';

test.describe('Pagination', { tag: '@ui' }, () => {
  test('page 2 shows the next products', async ({ homePage, api }) => {
    const expected = (await api.products({ ...PRODUCT_LIST_DEFAULTS, page: 2 })).map((product) => product.name);
    // An empty page 2 would match an empty list in the shop, so first check that it has products.
    expect(expected.length, 'products on page 2').toBeGreaterThan(0);

    await homePage.open();
    await homePage.goToPage(2);

    await expect(homePage.productNames).toHaveText(expected);
  });
});
