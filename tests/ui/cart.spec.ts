/*
 * Made from test-cases/cart.md by Claude Code with the case-to-spec rules
 * (.claude/skills/case-to-spec), then reviewed and run on desktop and mobile. See docs/ai-workflow.md.
 * Preconditions come from fixtures (API data, a guest cart made through the API).
 * Steps go through page objects. Every expected result is an assertion in the test.
 */
import { expect, test } from '../../src/fixtures';
import { cents, usd } from '../../src/utils/money';

const testCase = (id: string) => ({ type: 'test case', description: `test-cases/cart.md: ${id}` });

test.describe('Cart', { tag: '@ui' }, () => {
  test(
    'TC-CART-01 add a product to the cart from the product page',
    { tag: '@smoke', annotation: testCase('TC-CART-01') },
    async ({ api, productPage, cartPage }) => {
      const [product] = await api.buyableProducts(1);

      await productPage.open(product.id);
      await productPage.addToCart(2);

      await expect(productPage.addedToCartMessage).toBeVisible();
      await expect(productPage.header.cartQuantity).toHaveText('2');

      await productPage.header.openCart();

      const line = cartPage.line(product.name);
      await expect(cartPage.lines).toHaveCount(1);
      await expect(line.quantity).toHaveValue('2');
      await expect(line.lineTotal).toHaveText(usd(cents(product.price) * 2));
      await expect(cartPage.total).toHaveText(usd(cents(product.price) * 2));
    },
  );

  test(
    'TC-CART-02 change the quantity in the cart',
    { annotation: testCase('TC-CART-02') },
    async ({ api, guestCart, cartPage }) => {
      const [first, second] = await api.buyableProducts(2);
      await guestCart([
        { product_id: first.id, quantity: 1 },
        { product_id: second.id, quantity: 1 },
      ]);

      await cartPage.open();
      await cartPage.line(second.name).setQuantity(3);

      await expect(cartPage.line(second.name).lineTotal).toHaveText(usd(cents(second.price) * 3));
      await expect(cartPage.total).toHaveText(usd(cents(first.price) + cents(second.price) * 3));
      await expect(cartPage.header.cartQuantity).toHaveText('4');
    },
  );

  test(
    'TC-CART-03 remove products from the cart',
    { annotation: testCase('TC-CART-03') },
    async ({ api, guestCart, cartPage }) => {
      const [first, second] = await api.buyableProducts(2);
      await guestCart([
        { product_id: first.id, quantity: 1 },
        { product_id: second.id, quantity: 1 },
      ]);

      await cartPage.open();
      await cartPage.line(first.name).remove();

      await expect(cartPage.lines).toHaveCount(1);
      await expect(cartPage.total).toHaveText(usd(cents(second.price)));

      await cartPage.line(second.name).remove();

      await expect(cartPage.emptyMessage).toBeVisible();
    },
  );
});
