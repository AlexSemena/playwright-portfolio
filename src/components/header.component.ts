import { test, type Locator, type Page } from '@playwright/test';

/** Top navigation bar. On narrow screens its links are behind the "Toggle navigation" button. */
export class HeaderComponent {
  /** Number of items in the cart. The shop hides it while the cart is empty. */
  readonly cartQuantity: Locator;
  /** Button with the customer's full name. The shop shows it only after a sign-in. */
  readonly userMenu: Locator;
  private readonly signOutLink: Locator;
  private readonly cartLink: Locator;
  private readonly menuToggle: Locator;

  constructor(page: Page) {
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.userMenu = page.getByTestId('nav-menu');
    this.signOutLink = page.getByTestId('nav-sign-out');
    this.cartLink = page.getByTestId('nav-cart');
    this.menuToggle = page.getByRole('button', { name: 'Toggle navigation' });
  }

  async openCart(): Promise<void> {
    await test.step(
      'Open the cart from the header',
      async () => {
        await this.expand(this.cartLink);
        await this.cartLink.click();
      },
      { box: true },
    );
  }

  async signOut(): Promise<void> {
    await test.step(
      'Sign out from the header',
      async () => {
        // The shop adds the user menu only when the customer's details have loaded.
        await this.userMenu.waitFor({ state: 'attached' });
        await this.expand(this.userMenu);
        await this.userMenu.click();
        await this.signOutLink.click();
      },
      { box: true },
    );
  }

  /** On a phone the menu is collapsed, so its links are hidden until you open the menu. Does nothing on a desktop. */
  private async expand(link: Locator): Promise<void> {
    if ((await link.isHidden()) && (await this.menuToggle.isVisible())) {
      await this.menuToggle.click();
    }
  }
}
