import type { AddressQuery } from '../api/toolshop-api';
import type { Guest } from '../pages/checkout.page';

/** A made-up guest. example.com is reserved for examples, so no real person gets an email. */
export const GUEST: Guest = { email: 'guest@example.com', firstName: 'Test', lastName: 'Guest' };

/** Made-up address input. The shop answers it with a street, city and state. */
export const ADDRESS_QUERY: AddressQuery = { country: 'NL', postcode: '1234AB', house_number: '1' };
