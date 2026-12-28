import { existsSync } from 'node:fs';

// Local runs can keep their settings in .env (see .env.example). Git ignores that file.
if (existsSync('.env')) process.loadEnvFile('.env');

/**
 * Where the shop runs. The defaults point to the public Toolshop demo.
 * Set BASE_URL and API_URL to test another copy, for example a Toolshop that you run yourself.
 */
export const environment = {
  baseURL: process.env.BASE_URL ?? 'https://practicesoftwaretesting.com',
  apiURL: process.env.API_URL ?? 'https://api.practicesoftwaretesting.com',
};

/**
 * The customer that the sign-in tests use, from CUSTOMER_EMAIL and CUSTOMER_PASSWORD.
 * Without them those tests are skipped, and all other tests still run.
 */
export const customerCredentials =
  process.env.CUSTOMER_EMAIL && process.env.CUSTOMER_PASSWORD
    ? { email: process.env.CUSTOMER_EMAIL, password: process.env.CUSTOMER_PASSWORD }
    : undefined;

/** Set SKIP_UI_SIGN_IN=1 where the shop's bot protection blocks a sign-in in the browser, as on GitHub's runners. */
export const skipUiSignIn = process.env.SKIP_UI_SIGN_IN === '1';
