import { CartCreatedSchema, CartItemAddedSchema, CartSchema, MessageSchema, ValidationErrorSchema } from '../../src/api/schemas';
import type { ToolshopApi } from '../../src/api/toolshop-api';
import { expect, test } from '../../src/fixtures';

const UNKNOWN_ID = '01ZZZZZZZZZZZZZZZZZZZZZZZZ';

/** Reads a cart and returns { productId: quantity }. */
async function quantities(api: ToolshopApi, cartId: string): Promise<Record<string, number>> {
  const response = await api.getCart(cartId);
  await expect(response).toHaveStatus(200);
  const body: unknown = await response.json();
  expect(body).toMatchSchema(CartSchema);
  return Object.fromEntries(CartSchema.parse(body).cart_items.map((item) => [item.product_id, item.quantity]));
}

const invalidItems = [
  { name: 'unknown product', item: () => ({ product_id: UNKNOWN_ID, quantity: 1 }), fields: ['product_id'] },
  { name: 'quantity 0', item: (productId: string) => ({ product_id: productId, quantity: 0 }), fields: ['quantity'] },
  { name: 'negative quantity', item: (productId: string) => ({ product_id: productId, quantity: -1 }), fields: ['quantity'] },
  { name: 'quantity is text', item: (productId: string) => ({ product_id: productId, quantity: 'two' }), fields: ['quantity'] },
  { name: 'empty body', item: () => ({}), fields: ['product_id', 'quantity'] },
];

test.describe('Carts API', { tag: '@api' }, () => {
  test('guest cart lifecycle: create, add, update, remove, delete', { tag: '@smoke' }, async ({ api }) => {
    const [first, second] = await api.buyableProducts(2);

    const cartId = await test.step('create an empty cart', async () => {
      const response = await api.createCart();
      await expect(response).toHaveStatus(201);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(CartCreatedSchema);
      return CartCreatedSchema.parse(body).id;
    });

    await test.step('add two products; the same product again adds to its quantity', async () => {
      const items = [
        { product_id: first.id, quantity: 2 },
        { product_id: second.id, quantity: 1 },
        { product_id: first.id, quantity: 1 },
      ];
      for (const item of items) {
        const response = await api.addToCart(cartId, item);
        await expect(response).toHaveStatus(200);
        const body: unknown = await response.json();
        expect(body).toMatchSchema(CartItemAddedSchema);
      }
      expect(await quantities(api, cartId)).toEqual({ [first.id]: 3, [second.id]: 1 });
    });

    await test.step('set a new quantity', async () => {
      await expect(await api.updateQuantity(cartId, { product_id: first.id, quantity: 5 })).toHaveStatus(200);
      expect(await quantities(api, cartId)).toEqual({ [first.id]: 5, [second.id]: 1 });
    });

    await test.step('remove one product', async () => {
      await expect(await api.removeFromCart(cartId, second.id)).toHaveStatus(204);
      expect(await quantities(api, cartId)).toEqual({ [first.id]: 5 });
    });

    await test.step('delete the cart', async () => {
      await expect(await api.deleteCart(cartId)).toHaveStatus(204);
      const response = await api.getCart(cartId);
      await expect(response).toHaveStatus(404);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(MessageSchema);
    });
  });

  for (const { name, item, fields } of invalidItems) {
    test(`rejects an invalid item: ${name}`, async ({ api, emptyCart }) => {
      const [product] = await api.buyableProducts(1);

      const response = await api.addToCart(emptyCart, item(product.id));

      await expect(response).toHaveStatus(422);
      const body: unknown = await response.json();
      expect(body).toMatchSchema(ValidationErrorSchema);
      expect(Object.keys(ValidationErrorSchema.parse(body).errors).sort()).toEqual([...fields].sort());
      expect(await quantities(api, emptyCart), 'the cart must stay empty').toEqual({});
    });
  }

  test('adding to an unknown cart returns 404', async ({ api }) => {
    const [product] = await api.buyableProducts(1);

    const response = await api.addToCart(UNKNOWN_ID, { product_id: product.id, quantity: 1 });

    await expect(response).toHaveStatus(404);
    expect(await response.json()).toEqual({ message: 'Cart not found' });
  });
});
