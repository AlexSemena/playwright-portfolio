---
name: case-to-spec
description: Turn a plain test case from test-cases/*.md into a Playwright spec that uses this repo's fixtures, page objects and rules, run it, and report to the reviewer. Use when the user asks to automate, implement or generate a test from a test case, for example "automate TC-CART-04".
---

# Test case to Playwright spec

Input: a test case file in `test-cases/` and, optionally, one case id (for example `TC-CART-04`).
Output: a passing spec in `tests/ui/` or `tests/api/`, and a short report for the human reviewer.

## Steps

1. Read `AGENTS.md`, the test case, `src/fixtures/index.ts`, and the page objects and components that the case touches.
2. Map each part of the case to code:
   - Preconditions: fixtures and API data (`api`, `guestCart`, `emptyCart`). Do not hard-code ids or prices.
   - Steps: existing page-object methods. If a method is missing, add it to the page object or component that owns that part of the page.
   - Expected results: `expect` assertions in the test. Every expected line gets at least one assertion.
3. Check each new locator on the live shop before you use it: the Playwright MCP browser, or `npx playwright codegen https://practicesoftwaretesting.com`. Follow the locator order in `AGENTS.md`.
4. Write the test:
   - Title: `<case id> <behavior>`, for example `TC-CART-04 the cart keeps its items after a page reload`.
   - Annotation: `{ type: 'test case', description: 'test-cases/<file>.md: <case id>' }` (use the `testCase()` helper if the spec has one).
   - Tag `@smoke` only when the case says "Priority: high (smoke)".
   - One test for each case. Keep the step order of the case.
5. Run it: `npx playwright test <spec> --project=chromium --project=mobile --repeat-each=20 --workers=2`.
   - If it fails because of your code, fix the code.
   - If the shop does not do what the case expects, stop. Report it as a possible bug. Do not change the expected result to make the test pass.
6. Run `npm run check`.
7. Report to the reviewer:
   - the spec and the page-object changes;
   - which assertion covers which expected result;
   - what you assumed and what you could not check.

## Do not

- Change the meaning of the test case. If the case is not clear, ask.
- Use `waitForTimeout`, `force: true`, or a CSS selector where a role, label or `data-test` exists.
- Add a dependency.
- Commit. The human reviews the diff and commits.
