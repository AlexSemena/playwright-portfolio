# Login test cases

Plain test cases for signing in and out.
The spec made from this file is [tests/ui/login.spec.ts](../tests/ui/login.spec.ts).
"A customer" is the account from `CUSTOMER_EMAIL` and `CUSTOMER_PASSWORD`.

## TC-LOGIN-01 Sign in with valid credentials

Priority: high (smoke)

Preconditions:

- The visitor is a guest.

Steps:

1. Open the sign-in page.
2. Enter the email and the password of a customer.
3. Click "Login".

Expected result:

- The "My account" page opens.
- The header shows the first and last name of the customer.

## TC-LOGIN-02 Sign out

Priority: medium

Preconditions:

- A customer is signed in.

Steps:

1. Open the user menu in the header and click "Sign out".
2. Open the account page again.

Expected result:

- After step 1: the sign-in page shows, and the user menu is gone from the header.
- After step 2: the shop sends the visitor to the sign-in page.

## TC-LOGIN-03 Sign in with an unknown account

Priority: medium

The case uses an email that no account has. Wrong passwords for a real account would lock it,
and other people use the same demo accounts.

Steps:

1. Open the sign-in page.
2. Enter an unknown email and any password.
3. Click "Login".

Expected result:

- The message "Invalid email or password" shows.
- The visitor stays on the sign-in page.

## TC-LOGIN-04 Submit the empty form

Priority: low

Steps:

1. Open the sign-in page.
2. Click "Login".

Expected result:

- The messages "Email is required" and "Password is required" show.

## TC-LOGIN-05 A guest cannot open the account page

Priority: medium

Preconditions:

- The visitor is a guest.

Steps:

1. Open the account page by its address.

Expected result:

- The shop sends the visitor to the sign-in page.
