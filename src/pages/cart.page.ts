import { test, type Locator, type Page } from '@playwright/test';
import { CartLineComponent } from '../components/cart-line.component';
import { exactText } from '../utils/text';
import { BasePage } from './base.page';

/** Cart page: the first step of the checkout, /checkout. */
export class CartPage extends BasePage {
  readonly lines: Locator;
  readonly total: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.lines = page.getByRole('row').filter({ has: page.getByTestId('product-title') });
    this.total = page.getByTestId('cart-total');
    this.emptyMessage = page.getByText('The cart is empty. Nothing to display.');
  }

  async open(): Promise<void> {
    await test.step(
      'Open the cart page',
      async () => {
        await this.page.goto('/checkout');
      },
      { box: true },
    );
  }

  /** The line of one product. The name must match the whole product title. */
  line(productName: string): CartLineComponent {
    const title = this.page.getByTestId('product-title').filter({ hasText: exactText(productName) });
    return new CartLineComponent(this.page, this.lines.filter({ has: title }), productName);
  }
}
