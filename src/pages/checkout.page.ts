import { test, type Locator, type Page } from '@playwright/test';
import type { AddressQuery } from '../api/toolshop-api';
import { BasePage } from './base.page';

export type Guest = { email: string; firstName: string; lastName: string };

/** The payment methods that need no card or account details. */
export type PaymentMethod = 'Cash on Delivery';

/** The checkout steps after the cart: guest details, billing address and payment. */
export class CheckoutPage extends BasePage {
  readonly guestEmailError: Locator;
  readonly guestFirstNameError: Locator;
  readonly guestLastNameError: Locator;
  readonly street: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly proceedToPayment: Locator;
  readonly checkPaymentButton: Locator;
  readonly paymentSuccess: Locator;
  readonly orderConfirmation: Locator;
  private readonly paymentMethod: Locator;
  private readonly confirmButton: Locator;
  private readonly proceedFromCart: Locator;
  private readonly guestTab: Locator;
  private readonly guestEmail: Locator;
  private readonly guestFirstName: Locator;
  private readonly guestLastName: Locator;
  private readonly guestSubmit: Locator;
  private readonly proceedAsGuest: Locator;
  private readonly country: Locator;
  private readonly postalCode: Locator;
  private readonly houseNumber: Locator;

  constructor(page: Page) {
    super(page);
    // Every step has its own "Proceed to checkout" button, so data-test tells them apart.
    this.proceedFromCart = page.getByTestId('proceed-1');
    this.proceedAsGuest = page.getByTestId('proceed-2-guest');
    this.proceedToPayment = page.getByTestId('proceed-3');

    this.guestTab = page.getByRole('tab', { name: 'Continue as Guest' });
    // The hidden sign-in tab has an "Email address *" field too, so these fields use data-test.
    this.guestEmail = page.getByTestId('guest-email');
    this.guestFirstName = page.getByTestId('guest-first-name');
    this.guestLastName = page.getByTestId('guest-last-name');
    this.guestSubmit = page.getByTestId('guest-submit');
    this.guestEmailError = page.getByTestId('guest-email-error');
    this.guestFirstNameError = page.getByTestId('guest-first-name-error');
    this.guestLastNameError = page.getByTestId('guest-last-name-error');

    this.country = page.getByLabel('Country', { exact: true });
    this.postalCode = page.getByLabel('Postal code', { exact: true });
    this.houseNumber = page.getByLabel('House number', { exact: true });
    this.street = page.getByLabel('Street', { exact: true });
    this.city = page.getByLabel('City', { exact: true });
    this.state = page.getByLabel('State', { exact: true });

    this.paymentMethod = page.getByLabel('Payment Method', { exact: true });
    // One button with two jobs: "Check payment" first, then "Confirm" when the payment is accepted.
    this.checkPaymentButton = page.getByRole('button', { name: 'Check payment', exact: true });
    this.confirmButton = page.getByRole('button', { name: 'Confirm', exact: true });
    this.paymentSuccess = page.getByText('Payment was successful', { exact: true });
    this.orderConfirmation = page.getByText('Thanks for your order!');
  }

  /** From the open cart page to the guest form. */
  async startAsGuest(): Promise<void> {
    await test.step(
      'Start the checkout as a guest',
      async () => {
        await this.proceedFromCart.click();
        await this.guestTab.click();
      },
      { box: true },
    );
  }

  async submitEmptyGuestForm(): Promise<void> {
    await test.step(
      'Submit the guest form with no data',
      async () => {
        await this.guestSubmit.click();
      },
      { box: true },
    );
  }

  /** Fills the guest form and goes on to the billing address. */
  async continueAsGuest(guest: Guest): Promise<void> {
    await test.step(
      'Continue as a guest',
      async () => {
        await this.guestEmail.fill(guest.email);
        await this.guestFirstName.fill(guest.firstName);
        await this.guestLastName.fill(guest.lastName);
        await this.guestSubmit.click();
        await this.proceedAsGuest.click();
      },
      { box: true },
    );
  }

  /**
   * Types the country, postal code and house number. The shop then fills in the street, city and state.
   * Do not type those three by hand: a late lookup response overwrites them.
   */
  async lookUpAddress(address: AddressQuery): Promise<void> {
    await test.step(
      `Look up the address ${address.postcode} ${address.house_number}`,
      async () => {
        await this.country.selectOption(address.country);
        await this.postalCode.fill(address.postcode);
        await this.houseNumber.fill(address.house_number);
      },
      { box: true },
    );
  }

  async goToPayment(): Promise<void> {
    await test.step(
      'Go to the payment step',
      async () => {
        // The button is off until the address is complete, so this also waits for the address lookup.
        await this.proceedToPayment.click({ trial: true });
        // The shop looks the address up twice: after the postal code and after the house number. The first answer
        // turns the button on, then the loading message of the second lookup moves it. A mouse click at that moment
        // goes down on the button and up next to it, so it is lost. The Enter key does not depend on the position.
        await this.proceedToPayment.press('Enter');
      },
      { box: true },
    );
  }

  async pay(method: PaymentMethod): Promise<void> {
    await test.step(
      `Pay with "${method}"`,
      async () => {
        await this.paymentMethod.selectOption({ label: method });
        await this.checkPaymentButton.click();
      },
      { box: true },
    );
  }

  async confirmOrder(): Promise<void> {
    await test.step(
      'Confirm the order',
      async () => {
        await this.confirmButton.click();
      },
      { box: true },
    );
  }
}
