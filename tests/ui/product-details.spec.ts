import { expect, test } from '../../src/fixtures';
import { PRODUCT_LIST_DEFAULTS } from '../../src/pages/home.page';

test.describe('Product details', { tag: '@ui' }, () => {
  test('a product opens from the list with the same name and price as the API', async ({
    homePage,
    productPage,
    api,
    page,
  }) => {
    const [product] = await api.products(PRODUCT_LIST_DEFAULTS);

    await homePage.open();
    await homePage.openProduct(product.name);

    await expect(page).toHaveURL(new RegExp(`/product/${product.id}$`));
    await expect(productPage.name).toHaveText(product.name);
    await expect(productPage.unitPrice).toHaveText(product.price.toFixed(2));
  });
});
