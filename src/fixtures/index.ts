import { test as base } from '@playwright/test';
import { ToolshopApi, type CartItem, type Credentials } from '../api/toolshop-api';
import { customerCredentials, environment, skipUiSignIn } from '../config/environments';
import { AccountPage } from '../pages/account.page';
import { CartPage } from '../pages/cart.page';
import { CheckoutPage } from '../pages/checkout.page';
import { HomePage } from '../pages/home.page';
import { LoginPage } from '../pages/login.page';
import { ProductPage } from '../pages/product.page';

export { expect } from './matchers';

export type ApiOptions = {
  /** Base URL of the Toolshop API. playwright.config.ts sets it; a project can override it. */
  apiURL: string;
};

type Fixtures = {
  /** Typed API client for test data and API checks. */
  api: ToolshopApi;
  homePage: HomePage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  loginPage: LoginPage;
  accountPage: AccountPage;
  /** Credentials of a customer. A test that uses them is skipped when they are not set. */
  customer: Credentials;
  /** Id of an empty guest cart, made through the API with no browser. The fixture deletes it after the test. */
  emptyCart: string;
  /**
   * Creates a guest cart with the given items through the API and links it to the browser,
   * so a UI test starts on a ready cart without clicking through the shop.
   * Call it before the test opens a page. The fixture deletes the cart after the test.
   */
  guestCart: (items: CartItem[]) => Promise<string>;
};

// Analytics and beacons that the shop loads. Tests do not need them, and blocking them
// keeps pages faster and keeps test runs out of the shop's visitor statistics.
const TRACKERS = /google-analytics\.com|googletagmanager\.com|cloudflareinsights\.com/;

export const test = base.extend<ApiOptions & Fixtures>({
  apiURL: [environment.apiURL, { option: true }],

  api: async ({ playwright, apiURL }, use, testInfo) => {
    const request = await playwright.request.newContext({
      baseURL: apiURL,
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    const api = new ToolshopApi(request);
    await use(api);
    // When a test fails, attach its API calls (method, URL, status, time) to the report.
    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('api-calls.json', {
        body: JSON.stringify(api.calls, null, 2),
        contentType: 'application/json',
      });
    }
    await request.dispose();
  },

  context: async ({ context }, use) => {
    await context.route(TRACKERS, (route) => route.abort());
    await use(context);
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },

  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },

  // Playwright needs the empty pattern here: this fixture uses no other fixture.
  // eslint-disable-next-line no-empty-pattern
  customer: async ({}, use, testInfo) => {
    testInfo.skip(!customerCredentials, 'Set CUSTOMER_EMAIL and CUSTOMER_PASSWORD to run the sign-in tests');
    testInfo.skip(
      skipUiSignIn && testInfo.project.name !== 'api',
      "The shop's bot protection blocks a sign-in in the browser here (SKIP_UI_SIGN_IN)",
    );
    await use(customerCredentials as Credentials);
  },

  emptyCart: async ({ api }, use) => {
    const cartId = await api.createCartWith([]);
    await use(cartId);
    await api.deleteCart(cartId);
  },

  guestCart: async ({ api, page }, use) => {
    const created: string[] = [];
    await use(async (items) => {
      const cartId = await api.createCartWith(items);
      created.push(cartId);
      const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
      // The shop keeps the guest cart id in sessionStorage. Put it there before the app starts.
      await page.addInitScript(
        ({ id, count }) => {
          if (!sessionStorage.getItem('cart_id')) {
            sessionStorage.setItem('cart_id', id);
            sessionStorage.setItem('cart_quantity', String(count));
          }
        },
        { id: cartId, count: quantity },
      );
      return cartId;
    });
    // Teardown: delete the carts of this test. The status is not checked: a test can delete a cart itself.
    for (const cartId of created) await api.deleteCart(cartId);
  },
});
