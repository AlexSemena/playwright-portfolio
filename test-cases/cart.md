# Cart test cases

Plain test cases for the guest cart, written the way a QA engineer writes them in a test management tool.
They are the input of the AI workflow in [docs/ai-workflow.md](../docs/ai-workflow.md).
The spec made from this file is [tests/ui/cart.spec.ts](../tests/ui/cart.spec.ts).

## TC-CART-01 Add a product to the cart from the product page

Priority: high (smoke)

Preconditions:

- The cart is empty.
- A product is in stock and is not a rental.

Steps:

1. Open the product page.
2. Set the quantity to 2.
3. Click "Add to cart".
4. Open the cart from the header.

Expected result:

- The message "Product added to shopping cart." shows.
- The cart icon in the header shows 2.
- The cart has one line for the product, with quantity 2.
- The line total and the cart total are 2 x the product price.

## TC-CART-02 Change the quantity in the cart

Priority: medium

Preconditions:

- The cart has two different products, 1 of each.

Steps:

1. Open the cart.
2. Change the quantity of the second product to 3.

Expected result:

- The line total of the second product is 3 x its price.
- The cart total is the price of the first product + 3 x the price of the second product.
- The cart icon in the header shows 4.

## TC-CART-03 Remove products from the cart

Priority: medium

Preconditions:

- The cart has two different products, 1 of each.

Steps:

1. Open the cart.
2. Remove the first product.
3. Remove the second product.

Expected result:

- After step 2: one line is left, and the cart total is the price of the second product.
- After step 3: the page shows "The cart is empty. Nothing to display."

## TC-CART-04 The cart keeps its items after a page reload

Priority: low

Status: not automated yet. Try the workflow on it: `/case-to-spec test-cases/cart.md TC-CART-04`.

Preconditions:

- The cart has one product, quantity 2.

Steps:

1. Open the cart.
2. Reload the page.

Expected result:

- The cart still has one line for the product, with quantity 2.
- The cart icon in the header shows 2.
