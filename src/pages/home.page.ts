import { test, type Locator, type Page } from '@playwright/test';
import type { ProductQuery } from '../api/toolshop-api';
import { FiltersComponent } from '../components/filters.component';
import { parsePrice } from '../utils/money';
import { exactText } from '../utils/text';
import { BasePage } from './base.page';

/**
 * Filters that the product list always sends: the price slider starts at $1 - $100,
 * and rentals have their own page. Use them when a test compares the list with the API.
 */
export const PRODUCT_LIST_DEFAULTS = { between: 'price,1,100', is_rental: false } as const satisfies ProductQuery;

/** The list shows this many products at a time. The rest are on the next pages. */
export const PRODUCTS_PER_PAGE = 9;

/** The product list: home page with search, sort and filters. */
export class HomePage extends BasePage {
  readonly filters: FiltersComponent;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly searchResultCount: Locator;
  readonly noResults: Locator;
  private readonly productCards: Locator;
  private readonly searchTerm: Locator;

  constructor(page: Page) {
    super(page);
    this.filters = new FiltersComponent(page);
    // Product cards have data-test="product-<26-character id>".
    this.productCards = page.getByTestId(/^product-[0-9a-z]{26}$/i);
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.searchTerm = page.getByTestId('search-term');
    this.searchResultCount = page.getByTestId('search-result-count');
    this.noResults = page.getByTestId('no-results');
  }

  async open(): Promise<void> {
    await test.step(
      'Open the product list',
      async () => {
        await this.page.goto('/');
        await this.productNames.first().waitFor();
      },
      { box: true },
    );
  }

  async search(term: string): Promise<void> {
    await this.filters.search(term);
    // Wait until the page shows the results for this term, not the list from before.
    await this.searchTerm.filter({ hasText: exactText(term) }).waitFor();
  }

  async openProduct(name: string): Promise<void> {
    await test.step(
      `Open the product "${name}"`,
      async () => {
        await this.productCards.filter({ has: this.page.getByRole('heading', { name, exact: true }) }).click();
      },
      { box: true },
    );
  }

  /** Goes to a page of the product list with the numbered buttons below it. */
  async goToPage(pageNumber: number): Promise<void> {
    await test.step(
      `Go to page ${pageNumber} of the product list`,
      async () => {
        await this.page.getByRole('button', { name: `Page-${pageNumber}`, exact: true }).click();
      },
      { box: true },
    );
  }

  async names(): Promise<string[]> {
    return (await this.productNames.allInnerTexts()).map((name) => name.trim());
  }

  async prices(): Promise<number[]> {
    return (await this.productPrices.allInnerTexts()).map(parsePrice);
  }
}
