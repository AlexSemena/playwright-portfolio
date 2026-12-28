import { test, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/** "My account" page: /account. Only a signed-in customer can open it. */
export class AccountPage extends BasePage {
  readonly title: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByRole('heading', { level: 1, name: 'My account' });
  }

  async open(): Promise<void> {
    await test.step(
      'Open the account page',
      async () => {
        await this.page.goto('/account');
      },
      { box: true },
    );
  }
}
