import { test, type Locator, type Page } from '@playwright/test';

/** Top navigation bar. On narrow screens its links are behind the "Toggle navigation" button. */
export class HeaderComponent {
  /** Number of items in the cart. The shop hides it while the cart is empty. */
  readonly cartQuantity: Locator;
  private readonly cartLink: Locator;
  private readonly menuToggle: Locator;

  constructor(page: Page) {
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.cartLink = page.getByTestId('nav-cart');
    this.menuToggle = page.getByRole('button', { name: 'Toggle navigation' });
  }

  async openCart(): Promise<void> {
    await test.step(
      'Open the cart from the header',
      async () => {
        // On a phone the menu is collapsed, so the cart link is hidden until you open the menu.
        if ((await this.cartLink.isHidden()) && (await this.menuToggle.isVisible())) {
          await this.menuToggle.click();
        }
        await this.cartLink.click();
      },
      { box: true },
    );
  }
}
