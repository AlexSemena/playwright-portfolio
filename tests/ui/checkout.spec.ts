/*
 * Automates test-cases/checkout.md. Only TC-CHECKOUT-01 places an order in the shared demo shop.
 */
import { expect, test } from '../../src/fixtures';
import { ADDRESS_QUERY, GUEST } from '../../src/utils/test-data';

const testCase = (id: string) => ({ type: 'test case', description: `test-cases/checkout.md: ${id}` });

test.describe('Guest checkout', { tag: '@ui' }, () => {
  test.beforeEach(async ({ api, guestCart, cartPage, checkoutPage }) => {
    const [product] = await api.buyableProducts(1);
    await guestCart([{ product_id: product.id, quantity: 2 }]);
    await cartPage.open();
    await checkoutPage.startAsGuest();
  });

  test(
    'TC-CHECKOUT-01 place an order as a guest',
    { tag: '@smoke', annotation: testCase('TC-CHECKOUT-01') },
    async ({ checkoutPage }) => {
      await expect(checkoutPage.header.cartQuantity).toHaveText('2');

      await checkoutPage.continueAsGuest(GUEST);
      await checkoutPage.lookUpAddress(ADDRESS_QUERY);
      await checkoutPage.goToPayment();
      await checkoutPage.pay('Cash on Delivery');

      await expect(checkoutPage.paymentSuccess).toBeVisible();

      await checkoutPage.confirmOrder();

      await expect(checkoutPage.orderConfirmation).toHaveText(/Your invoice number is INV-\d+\./);
      await expect(checkoutPage.header.cartQuantity).toBeHidden();
    },
  );

  test(
    'TC-CHECKOUT-02 the guest form requires all its fields',
    { annotation: testCase('TC-CHECKOUT-02') },
    async ({ checkoutPage }) => {
      await checkoutPage.submitEmptyGuestForm();

      await expect(checkoutPage.guestEmailError).toHaveText('Email is required');
      await expect(checkoutPage.guestFirstNameError).toHaveText('First name is required');
      await expect(checkoutPage.guestLastNameError).toHaveText('Last name is required');
    },
  );

  test(
    'TC-CHECKOUT-03 the shop fills in the address from the postal code',
    { annotation: testCase('TC-CHECKOUT-03') },
    async ({ api, checkoutPage }) => {
      const address = await api.address(ADDRESS_QUERY);
      await checkoutPage.continueAsGuest(GUEST);
      await expect(checkoutPage.proceedToPayment).toBeDisabled();

      await checkoutPage.lookUpAddress(ADDRESS_QUERY);

      await expect(checkoutPage.street).toHaveValue(address.street);
      await expect(checkoutPage.city).toHaveValue(address.city);
      await expect(checkoutPage.state).toHaveValue(address.state);
      await expect(checkoutPage.proceedToPayment).toBeEnabled();
    },
  );

  test(
    'TC-CHECKOUT-04 a payment method is required',
    { annotation: testCase('TC-CHECKOUT-04') },
    async ({ checkoutPage }) => {
      await checkoutPage.continueAsGuest(GUEST);
      await checkoutPage.lookUpAddress(ADDRESS_QUERY);
      await checkoutPage.goToPayment();

      await expect(checkoutPage.checkPaymentButton).toBeVisible();
      await expect(checkoutPage.checkPaymentButton).toBeDisabled();
    },
  );
});
