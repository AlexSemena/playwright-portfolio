import { test, type Locator, type Page } from '@playwright/test';

/** One product line (table row) on the cart page. */
export class CartLineComponent {
  readonly quantity: Locator;
  readonly unitPrice: Locator;
  readonly lineTotal: Locator;
  private readonly removeButton: Locator;
  private readonly quantityUpdated: Locator;

  constructor(
    page: Page,
    readonly root: Locator,
    private readonly productName: string,
  ) {
    this.quantity = root.getByTestId('product-quantity');
    this.unitPrice = root.getByTestId('product-price');
    this.lineTotal = root.getByTestId('line-price');
    // The remove button shows only an icon. It has no text, no accessible name and no data-test,
    // so a CSS class inside this row is the only stable hook.
    this.removeButton = root.locator('a.btn-danger');
    this.quantityUpdated = page.getByRole('alert').filter({ hasText: 'Product quantity updated' });
  }

  async setQuantity(quantity: number): Promise<void> {
    await test.step(
      `Set the quantity of "${this.productName}" to ${quantity}`,
      async () => {
        await this.quantity.fill(String(quantity));
        // The shop saves the new quantity when the field loses focus.
        await this.quantity.press('Tab');
        await this.quantityUpdated.first().waitFor();
      },
      { box: true },
    );
  }

  async remove(): Promise<void> {
    await test.step(
      `Remove "${this.productName}" from the cart`,
      async () => {
        await this.removeButton.click();
      },
      { box: true },
    );
  }
}
