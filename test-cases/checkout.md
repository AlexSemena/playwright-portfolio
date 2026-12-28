# Guest checkout test cases

Plain test cases for the checkout without an account. The cart itself is covered in [cart.md](cart.md).
The spec made from this file is [tests/ui/checkout.spec.ts](../tests/ui/checkout.spec.ts).

All data is made up. The only payment method used is "Cash on Delivery", which needs no card or account details.

## TC-CHECKOUT-01 Place an order as a guest

Priority: high (smoke)

Preconditions:

- The cart has one product, quantity 2.

Steps:

1. Open the cart and proceed to the checkout.
2. Continue as a guest with an email, first name and last name.
3. Enter the country, postal code and house number, and proceed.
4. Pay with "Cash on Delivery".
5. Confirm the order.

Expected result:

- After step 4: the message "Payment was successful" shows.
- After step 5: the page thanks for the order and shows an invoice number.
- The cart icon in the header shows no quantity.

## TC-CHECKOUT-02 The guest form requires all its fields

Priority: medium

Preconditions:

- The cart has one product.

Steps:

1. Open the cart, proceed to the checkout and choose "Continue as Guest".
2. Submit the empty form.

Expected result:

- The email, first name and last name fields each show that they are required.

## TC-CHECKOUT-03 The shop fills in the address from the postal code

Priority: medium

Preconditions:

- The cart has one product, and the guest details are entered.

Steps:

1. On the billing address step, enter the country, postal code and house number.

Expected result:

- Before step 1: the button to the payment step is off.
- After step 1: the street, city and state match the address lookup, and the button is on.

## TC-CHECKOUT-04 A payment method is required

Priority: medium

Preconditions:

- The cart has one product, and the guest details and address are entered.

Steps:

1. Go to the payment step and choose no payment method.

Expected result:

- The "Check payment" button is off.
