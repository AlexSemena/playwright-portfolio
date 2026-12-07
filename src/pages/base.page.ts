import type { Page } from '@playwright/test';
import { HeaderComponent } from '../components/header.component';

/** Parts that every shop page has. Pages own locators and actions; tests own the assertions. */
export abstract class BasePage {
  readonly header: HeaderComponent;

  protected constructor(protected readonly page: Page) {
    this.header = new HeaderComponent(page);
  }
}
