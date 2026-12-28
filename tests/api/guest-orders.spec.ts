import { GuestInvoiceSchema, ValidationErrorSchema, type Address } from '../../src/api/schemas';
import { expect, test } from '../../src/fixtures';
import { cents } from '../../src/utils/money';
import { ADDRESS_QUERY, GUEST } from '../../src/utils/test-data';

function guestOrder(cartId: string, address: Address) {
  return {
    cart_id: cartId,
    guest_email: GUEST.email,
    guest_first_name: GUEST.firstName,
    guest_last_name: GUEST.lastName,
    billing_street: address.street,
    billing_city: address.city,
    billing_state: address.state,
    billing_country: address.country,
    billing_postal_code: address.postcode,
    payment_method: 'cash-on-delivery',
    payment_details: {},
  };
}

const invalidOrders = [
  { name: 'the email is not valid', change: { guest_email: 'not-an-email' }, fields: ['guest_email'] },
  { name: 'the city is not in the country', change: { billing_city: 'No such city' }, fields: ['billing_country'] },
];

test.describe('Guest orders API', { tag: '@api' }, () => {
  test('a guest order returns an invoice with the right total', { tag: '@smoke' }, async ({ api }) => {
    const [product] = await api.buyableProducts(1);
    const address = await api.address(ADDRESS_QUERY);
    const cartId = await api.createCartWith([{ product_id: product.id, quantity: 3 }]);

    const response = await api.createGuestInvoice(guestOrder(cartId, address));

    await expect(response).toHaveStatus(201);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(GuestInvoiceSchema);
    const invoice = GuestInvoiceSchema.parse(body);
    expect(invoice).toMatchObject({ billing_street: address.street, billing_city: address.city });
    expect(cents(invoice.subtotal)).toBe(cents(product.price) * 3);
    expect(cents(invoice.total)).toBe(
      cents(invoice.subtotal) - cents(invoice.additional_discount_amount) - cents(invoice.eco_discount_amount),
    );
  });

  test('an empty order lists every missing field', async ({ api }) => {
    const response = await api.createGuestInvoice({});

    await expect(response).toHaveStatus(422);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(ValidationErrorSchema);
    expect(Object.keys(ValidationErrorSchema.parse(body).errors).sort()).toEqual([
      'billing_city',
      'billing_country',
      'billing_street',
      'cart_id',
      'guest_email',
      'guest_first_name',
      'guest_last_name',
      'payment_details',
      'payment_method',
    ]);
  });

  for (const { name, change, fields } of invalidOrders) {
    test(`rejects an order when ${name}`, async ({ api, emptyCart }) => {
      const address = await api.address(ADDRESS_QUERY);

      const response = await api.createGuestInvoice({ ...guestOrder(emptyCart, address), ...change });

      await expect(response).toHaveStatus(422);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(ValidationErrorSchema);
      expect(Object.keys(ValidationErrorSchema.parse(body).errors)).toEqual(fields);
    });
  }
});
