import { test, type Locator, type Page } from '@playwright/test';

export type SortLabel =
  | 'Name (A - Z)'
  | 'Name (Z - A)'
  | 'Price (High - Low)'
  | 'Price (Low - High)'
  | 'CO₂ Rating (A - E)'
  | 'CO₂ Rating (E - A)';

/** Sort, search and category filters of the product list. On narrow screens they are behind the "Filters" button. */
export class FiltersComponent {
  private readonly toggle: Locator;
  private readonly sortSelect: Locator;
  private readonly searchInput: Locator;
  private readonly searchButton: Locator;

  constructor(private readonly page: Page) {
    this.toggle = page.getByRole('button', { name: 'Filters', exact: true });
    this.sortSelect = page.getByTestId('sort');
    this.searchInput = page.getByTestId('search-query');
    this.searchButton = page.getByTestId('search-submit');
  }

  async search(term: string): Promise<void> {
    await test.step(
      `Search for "${term}"`,
      async () => {
        await this.expand();
        await this.searchInput.fill(term);
        await this.searchButton.click();
      },
      { box: true },
    );
  }

  async sortBy(label: SortLabel): Promise<void> {
    await test.step(
      `Sort by "${label}"`,
      async () => {
        await this.expand();
        await this.sortSelect.selectOption({ label });
      },
      { box: true },
    );
  }

  async filterByCategory(name: string): Promise<void> {
    await test.step(
      `Filter by the category "${name}"`,
      async () => {
        await this.expand();
        await this.page.getByRole('checkbox', { name, exact: true }).check();
      },
      { box: true },
    );
  }

  /** Opens the filter panel when the layout hides it (phones). Does nothing on a desktop. */
  private async expand(): Promise<void> {
    if ((await this.sortSelect.isHidden()) && (await this.toggle.isVisible())) {
      await this.toggle.click();
    }
  }
}
