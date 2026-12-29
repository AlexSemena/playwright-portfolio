# AGENTS.md

Rules for AI coding agents (Claude Code, Codex, Cursor, Copilot) and for people who work in this repo.

## Project

- Playwright Test + TypeScript tests for [Toolshop](https://practicesoftwaretesting.com), a public demo shop.
- `src/` holds the framework:
  - `src/api` - API client and Zod schemas
  - `src/fixtures` - fixtures and custom matchers
  - `src/pages`, `src/components` - page objects and component objects
  - `src/utils` - small helpers (money, text)
- `tests/api` holds API tests, `tests/ui` holds UI tests. `tests/health.setup.ts` is a health check that the other projects depend on.
- `scripts/clean-allure-results.mts` cleans the public Allure report. If a test types or attaches a new secret, add it there.
- `shop/` builds and starts a private copy of the shop. CI tests that copy. Never push its images or upload them as artifacts: the shop's license does not allow it.
- `load/` holds the k6 load test. k6 runs it in Docker, not Node.js, so it can import k6's own modules and files in `load/`, but nothing from `src/` or `node_modules/`.
- `test-cases/` holds plain test cases. The `case-to-spec` skill turns them into specs.
- `.claude/agents/code-reviewer.md` is the Code reviewer, the agent that reviews every pull request before Codex. Its memory is in `.claude/agent-memory/code-reviewer/`: only that agent changes it.

## Commands

- `npm test` runs all tests on the installed Google Chrome (no browser download).
- `npx playwright test tests/ui/cart.spec.ts --project=chromium` runs one file on one project.
- `npm run shop:up` starts a private copy of the shop in Docker, `npm run test:shop` runs the tests against it, and `npm run shop:down` removes it.
- `npm run test:load` runs the load test against that copy. Never point it at the public shop: that is someone else's server.
- `npm run check` runs the type check and ESLint. Run it before you finish.

## Rules for test code

1. In `tests/`, import `test` and `expect` from `src/fixtures`, not from `@playwright/test`. Page objects, components and the API client import `test` from `@playwright/test` for `test.step`: the fixtures import them, so importing the fixtures back would be circular.
2. Keep locators and actions in page objects and components. Keep assertions in tests.
3. Pick locators in this order: `getByRole`, `getByLabel`, `getByText`, then `getByTestId` (the shop uses `data-test`). Use CSS only when nothing else exists, and add a comment that says why.
4. Do not use `waitForTimeout`, `networkidle` or `force: true`. Wait with web-first assertions (`await expect(locator).toHaveText(...)`) or `locator.waitFor()`.
5. Await every Playwright call. ESLint fails on a floating promise.
6. Get test data from the API (`api` fixture) or make it through the API (`guestCart`, `emptyCart`). Do not hard-code ids or prices: the shop is shared, and other people change its data.
7. Check API responses with the Zod schemas in `src/api/schemas.ts` and `expect(body).toMatchSchema(...)`. Check status codes with `await expect(response).toHaveStatus(...)`.
8. Make every UI test pass on the `chromium` and the `mobile` project. Components handle the phone layout (collapsed menu, Filters button). Tests do not branch on the screen size.
9. Test one behavior in one test, and say that behavior in the title. Use the `@smoke` tag for the critical path only.
10. When a test comes from a test case, keep the case id in the title and in an annotation.
11. Sign in only with the `customer` fixture, and never change that account: other people use it too. Never send a wrong password for a real account, because that locks it. No sign-up, no contact form.

## Definition of done

- `npm run check` passes.
- New and changed tests pass 20 times in a row, so a flaky test does not get in: `npx playwright test <spec> --repeat-each=20 --workers=2`.
  Two workers keep the load on the shared shop low.
  UI tests do this on `chromium` and `mobile`. A skipped test does not count as passed.
- The pull request went through both reviews below, and both cover its latest commit.

## Review of a pull request

1. Open the pull request as a draft. Codex starts by itself when a pull request is opened or marked as ready, and it comes second.
2. Run the `code-reviewer` agent with the pull request number, and nothing else: your own opinion would influence it.
   It posts its comments and a verdict. If your tool does not list that agent, start a new agent or session with `.claude/agents/code-reviewer.md` as its instructions.
3. Fix every P1 and P2 comment, or reply with the reason when a comment is wrong. Reply to each one with the commit that fixes it, and push.
4. Run the agent again, until its verdict is "approved". After 3 rounds without an approval, or when a comment "needs the owner", ask the owner.
5. Only then mark the pull request as ready (`gh pr ready <number>`). That starts Codex. If Codex does not react in a few minutes, comment `@codex review`.
6. Fix what Codex finds, or reply with the reason. Run the Code reviewer again, so that it checks the fix and learns from what it missed. After its approval, comment `@codex review`.
7. When both have no open comments on the latest commit, the owner reads the pull request and decides about the merge. An approval of an agent never replaces that.
