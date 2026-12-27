import { randomUUID } from 'node:crypto';
import { CustomerSchema, LoginErrorSchema, MessageSchema, TokenSchema } from '../../src/api/schemas';
import { expect, test } from '../../src/fixtures';

const unknownEmail = () => `nobody-${randomUUID()}@example.com`;

const rejectedLogins = [
  // An unknown email, not a wrong password for a real account: that would lock a shared demo account.
  { name: 'unknown account', credentials: () => ({ email: unknownEmail(), password: randomUUID() }), error: 'Unauthorized' },
  { name: 'no password', credentials: () => ({ email: unknownEmail() }), error: 'Invalid login request' },
  { name: 'empty body', credentials: () => ({}), error: 'Invalid login request' },
];

test.describe('Login API', { tag: '@api' }, () => {
  test('a customer signs in, reads their profile and signs out', { tag: '@smoke' }, async ({ api, customer }) => {
    const token = await test.step('sign in', async () => {
      const response = await api.login(customer);
      await expect(response).toHaveStatus(200);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(TokenSchema);
      return TokenSchema.parse(body).access_token;
    });

    await test.step('the token opens the profile of this customer', async () => {
      const response = await api.getCurrentUser(token);
      await expect(response).toHaveStatus(200);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(CustomerSchema);
      expect(CustomerSchema.parse(body).email).toBe(customer.email);
    });

    await test.step('after the sign-out the token no longer works', async () => {
      const signOut = await api.logout(token);
      await expect(signOut).toHaveStatus(200);
      const signOutBody: unknown = await signOut.json();
      expect(signOutBody).toMatchSchema(MessageSchema);

      const profile = await api.getCurrentUser(token);
      await expect(profile).toHaveStatus(401);
      const profileBody: unknown = await profile.json();
      expect(profileBody).toMatchSchema(MessageSchema);
    });
  });

  for (const { name, credentials, error } of rejectedLogins) {
    test(`rejects a login: ${name}`, async ({ api }) => {
      const response = await api.login(credentials());

      await expect(response).toHaveStatus(401);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(LoginErrorSchema);
      expect(body).toEqual({ error });
    });
  }

  test('the profile needs a token', async ({ api }) => {
    const response = await api.getCurrentUser();

    await expect(response).toHaveStatus(401);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(MessageSchema);
    expect(body).toEqual({ message: 'Unauthorized' });
  });
});
