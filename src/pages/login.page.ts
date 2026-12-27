import { test, type Locator, type Page } from '@playwright/test';
import type { Credentials } from '../api/toolshop-api';
import { BasePage } from './base.page';

/** Sign-in page: /auth/login. */
export class LoginPage extends BasePage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submitButton: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;
  readonly loginError: Locator;

  constructor(page: Page) {
    super(page);
    this.email = page.getByLabel('Email address');
    this.password = page.getByLabel('Password *', { exact: true });
    this.submitButton = page.getByRole('button', { name: 'Login', exact: true });
    this.emailError = page.getByTestId('email-error');
    this.passwordError = page.getByTestId('password-error');
    this.loginError = page.getByTestId('login-error');
  }

  async open(): Promise<void> {
    await test.step(
      'Open the sign-in page',
      async () => {
        await this.page.goto('/auth/login');
        await this.submitButton.waitFor();
      },
      { box: true },
    );
  }

  async signIn({ email, password }: Credentials): Promise<void> {
    await test.step(
      `Sign in as ${email}`,
      async () => {
        await this.email.fill(email);
        await this.password.fill(password);
        await this.submitButton.click();
      },
      { box: true },
    );
  }

  /** Clicks "Login" with whatever the form holds, for the validation tests. */
  async submit(): Promise<void> {
    await test.step('Submit the sign-in form', () => this.submitButton.click(), { box: true });
  }
}
