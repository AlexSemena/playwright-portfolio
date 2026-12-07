import { test, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/** Product details page: /product/<id>. */
export class ProductPage extends BasePage {
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly addToCartButton: Locator;
  readonly addedToCartMessage: Locator;

  constructor(page: Page) {
    super(page);
    // Related products below also use data-test="product-name", so the title is found by its role.
    this.name = page.getByRole('heading', { level: 1 });
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.addedToCartMessage = page.getByRole('alert').filter({ hasText: 'Product added to shopping cart' });
  }

  async open(productId: string): Promise<void> {
    await test.step(
      `Open the product page ${productId}`,
      async () => {
        await this.page.goto(`/product/${productId}`);
        await this.name.waitFor();
      },
      { box: true },
    );
  }

  async addToCart(quantity = 1): Promise<void> {
    await test.step(
      `Add ${quantity} to the cart`,
      async () => {
        await this.quantity.fill(String(quantity));
        await this.addToCartButton.click();
        await this.addedToCartMessage.first().waitFor();
      },
      { box: true },
    );
  }
}
