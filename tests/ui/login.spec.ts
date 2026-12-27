import { randomUUID } from 'node:crypto';
import { expect, test } from '../../src/fixtures';

const testCase = (id: string) => ({ type: 'test case', description: `test-cases/login.md: ${id}` });

test.describe('Login', { tag: '@ui' }, () => {
  test(
    'TC-LOGIN-01 a customer signs in and sees the account page',
    { tag: '@smoke', annotation: testCase('TC-LOGIN-01') },
    async ({ api, customer, loginPage, accountPage, page }) => {
      const { first_name, last_name } = await api.currentUser(await api.accessToken(customer));

      await loginPage.open();
      await loginPage.signIn(customer);

      await expect(page).toHaveURL(/\/account$/);
      await expect(accountPage.title).toBeVisible();
      await expect(accountPage.header.userMenu).toHaveText(`${first_name} ${last_name}`);
    },
  );

  test(
    'TC-LOGIN-02 a customer signs out and loses access to the account page',
    { annotation: testCase('TC-LOGIN-02') },
    async ({ customer, loginPage, accountPage, page }) => {
      await loginPage.open();
      await loginPage.signIn(customer);
      await expect(accountPage.title).toBeVisible();

      await accountPage.header.signOut();

      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(loginPage.submitButton).toBeVisible();
      await expect(loginPage.header.userMenu).toHaveCount(0);

      await accountPage.open();

      await expect(page).toHaveURL(/\/auth\/login$/);
    },
  );

  test(
    'TC-LOGIN-03 an unknown account cannot sign in',
    { annotation: testCase('TC-LOGIN-03') },
    async ({ loginPage, page }) => {
      await loginPage.open();
      await loginPage.signIn({ email: `nobody-${randomUUID()}@example.com`, password: randomUUID() });

      await expect(loginPage.loginError).toHaveText('Invalid email or password');
      await expect(page).toHaveURL(/\/auth\/login$/);
    },
  );

  test(
    'TC-LOGIN-04 the empty form shows what is missing',
    { annotation: testCase('TC-LOGIN-04') },
    async ({ loginPage }) => {
      await loginPage.open();
      await loginPage.submit();

      await expect(loginPage.emailError).toHaveText('Email is required');
      await expect(loginPage.passwordError).toHaveText('Password is required');
    },
  );

  test(
    'TC-LOGIN-05 a guest who opens the account page lands on the sign-in page',
    { annotation: testCase('TC-LOGIN-05') },
    async ({ accountPage, loginPage, page }) => {
      await accountPage.open();

      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(loginPage.submitButton).toBeVisible();
    },
  );
});
