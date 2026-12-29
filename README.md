# Playwright + TypeScript test automation

[![Playwright tests](https://github.com/AlexSemena/playwright-portfolio/actions/workflows/playwright.yml/badge.svg)](https://github.com/AlexSemena/playwright-portfolio/actions/workflows/playwright.yml)
[![GitLab pipeline](https://gitlab.com/AlexSemena/playwright-portfolio/badges/main/pipeline.svg)](https://gitlab.com/AlexSemena/playwright-portfolio/-/pipelines)
[![Allure report](https://img.shields.io/badge/Allure-live_report-brightgreen)](https://alexsemena.github.io/playwright-portfolio/)

**[Open the live test report](https://alexsemena.github.io/playwright-portfolio/)**: the last run on `main`, with steps and history.

UI and API tests for [Toolshop](https://practicesoftwaretesting.com), a public demo shop made for test-automation practice.
This repo shows how I set up a Playwright Test project from zero, with an AI agent that writes the code: page objects, custom fixtures,
API tests with Zod schemas, Docker, GitHub Actions, GitLab CI, and an AI workflow that turns plain test cases into specs.

## Who does what

Claude Code writes all the code in this repo. I make the decisions:

- **I decide** on the structure, the infrastructure, and the tools and libraries, for example Allure for the public report.
- **I decide** what to test and how much to cover.
- **I write the instructions** that the agents follow. They are in [AGENTS.md](AGENTS.md).
- **Codex reviews** every pull request, and Claude fixes the problems it finds.
- **I review** every pull request and approve it before it is merged.

The first version went straight to `main`. Since then, every change goes through a [pull request](https://github.com/AlexSemena/playwright-portfolio/pulls?q=is%3Apr+is%3Amerged).

## What is inside

**Playwright Test**

- Custom fixtures ([src/fixtures/index.ts](src/fixtures/index.ts)): page objects, a typed API client, an option fixture for the API URL,
  a factory fixture that makes a guest cart through the API, and teardown that deletes the test data.
- Projects ([playwright.config.ts](playwright.config.ts)): `api`, `chromium`, `mobile` (Pixel 7), and also `firefox` and `webkit` in Docker and CI.
  A `health` setup project runs first. If the shop's API is down, you get one clear failure, not a red wall of UI tests.
- Parallel workers, 2 shards in CI, retries in CI only.
- Reporters: list, HTML and JUnit. Traces and screenshots on failure, video in CI.
  A failed test also gets its API calls (method, URL, status, time) attached to the report.
- Custom matchers ([src/fixtures/matchers.ts](src/fixtures/matchers.ts)): `toMatchSchema` (Zod) and `toHaveStatus`.
  Their failure messages show what is wrong, so a red CI run needs no rerun to understand it.

**Page Object Model**

- Pages ([src/pages](src/pages)) and components ([src/components](src/components)). Pages own locators and actions; tests own assertions.
- Components handle the phone layout: the header opens the collapsed menu, the filters open the "Filters" panel.
  The same tests run on desktop and mobile, with no `if` in the tests.
- Page-object actions run inside `test.step`, so the HTML report reads like a test case.

**API tests** ([tests/api](tests/api))

- Status codes, headers, pagination, filters, sorting and search.
  Search and filter results are compared with the full catalog, so a product that goes missing fails the test.
- Zod schemas ([src/api/schemas.ts](src/api/schemas.ts)) give the runtime check and the TypeScript type from one source:
  a generic pagination envelope, a recursive category tree, and `extend` / `omit` / `pick` for related shapes.
- Negative cases: 404 for unknown ids, and 422 validation errors as a data-driven table.
- A full guest-cart lifecycle: create, add, update, remove, delete.
- Guest orders: the invoice and its total, and the validation errors of a wrong order.
- Login: sign in, read the profile, sign out, and check that the old token no longer works. Rejected logins return 401.
- The shop UI sends its filters with the new HTTP `QUERY` method. One test checks that `GET` and `QUERY` return the same products.

**UI tests checked against the API** ([tests/ui](tests/ui))

- UI tests take the expected data from the API, not from hard-coded values.
  Example: the sort test compares the order on the page with the API order for the same filters.
- Three sort tests do not use the API at all, so they also catch a bug that the UI and the API share.
  For the same reason, one search test and one filter test take the expected products from the full catalog, not from the search or the filter.
- Guest checkout from the cart to the order confirmation ([tests/ui/checkout.spec.ts](tests/ui/checkout.spec.ts)),
  with the required fields and the address lookup. The cases are in [test-cases/checkout.md](test-cases/checkout.md).
- Login ([test-cases/login.md](test-cases/login.md)): sign in, sign out, an unknown account, the empty form,
  and a guest who tries to open the account page.

**Docker and CI**

- [Dockerfile](Dockerfile): the official Playwright image, pinned to the same version as `@playwright/test`. Arguments go to `playwright test`.
- [GitHub Actions](.github/workflows/playwright.yml): type check and lint, then the tests in the Docker image in 2 shards,
  then one merged HTML report and one JUnit file as artifacts.
- **Its own copy of the shop** ([shop/](shop)): each shard builds Toolshop from one fixed commit and starts it with a new database
  and demo data. So the sign-in tests run in all 4 browser projects, and an outage or a data change of the public shop does not break a pull request.
- A [small check against the public shop](.github/workflows/public-shop.yml) runs the smoke tests after each merge to `main`.
- [Allure Report 3](allurerc.mjs) on [GitHub Pages](https://alexsemena.github.io/playwright-portfolio/): each run on `main` publishes it, also when tests fail.
  The Playwright HTML report stays the tool for debugging, because it has the traces.
- [GitLab CI](.gitlab-ci.yml): the same suite in the Playwright image, 2 parallel shards, JUnit results in the pipeline "Tests" tab.
  It tests the public shop and runs on the [GitLab mirror of this repo](https://gitlab.com/AlexSemena/playwright-portfolio) ([pipelines](https://gitlab.com/AlexSemena/playwright-portfolio/-/pipelines)).

**AI workflow** ([docs/ai-workflow.md](docs/ai-workflow.md))

- Plain test cases ([test-cases/cart.md](test-cases/cart.md)) go to a Claude Code skill ([.claude/skills/case-to-spec](.claude/skills/case-to-spec/SKILL.md)).
  It writes the spec with the repo's page objects and fixtures, runs it on desktop and mobile, and reports to the reviewer.
  [tests/ui/cart.spec.ts](tests/ui/cart.spec.ts) was made this way.
- The rules for agents and for people are in [AGENTS.md](AGENTS.md).

**Code quality**

- Strict TypeScript. ESLint with type-aware `typescript-eslint` and `eslint-plugin-playwright`: a missing `await` fails the lint.

## Run it

You need Node.js 22.18 or later and Google Chrome. Local runs use the Chrome that you have, so Playwright downloads no browsers.

```bash
npm ci
npm test                # projects health, api, chromium, mobile
npm run test:api        # API tests only
npm run test:smoke      # tests tagged @smoke
npm run check           # type check and lint
npm run report          # open the last HTML report
```

The tests that sign in need a customer account. Copy `.env.example` to `.env` and fill in the shop's published demo customer.
In CI, set `CUSTOMER_EMAIL` and `CUSTOMER_PASSWORD` as repository secrets (GitHub) or CI/CD variables (GitLab).
Without them those tests are skipped, and all other tests still run.
Use only the demo customer in CI: the trace of a failed test contains the password, and CI uploads it with the Playwright report.
The public Allure report has no traces, videos or page snapshots, and [a script](scripts/clean-allure-results.mts) removes the login from its text.

### Run your own copy of the shop

With Docker you can start the same copy of the shop that CI uses. The first start builds it, which takes a minute or two.

```bash
npm run shop:up         # UI on http://localhost:4200, API on http://localhost:8091
npm run test:shop       # the tests against this copy
npm run shop:down       # stop it and remove its data
```

The shop's code is not in this repo: the [Dockerfile](shop/Dockerfile) downloads it from
[its own repo](https://github.com/testsmith-io/practice-software-testing).
Its license allows a private, non-commercial copy only, so nothing here uploads the built shop.
To test any other copy, set `BASE_URL` and `API_URL`.

### Run in Docker

The same image as in CI, with Chromium, Firefox and WebKit, against the public shop:

```bash
docker compose run --rm tests
docker compose run --rm tests --project=api
```

## Project structure

```text
.
├── .claude/skills/case-to-spec/   AI skill: test case -> spec
├── .github/workflows/             GitHub Actions: the main pipeline and the public shop check
├── .gitlab-ci.yml                 GitLab CI pipeline
├── Dockerfile, docker-compose.yml test runner image
├── playwright.config.ts           projects, reporters, traces
├── merge.config.ts, allurerc.mjs  merged reports and the public Allure report
├── shop/                          our own copy of the shop for CI: Dockerfile, compose file, nginx
├── scripts/                       cleans the Allure results before CI publishes them
├── docs/ai-workflow.md            how the AI workflow works
├── test-cases/                    plain test cases (input for the skill)
├── src/
│   ├── api/                       API client and Zod schemas
│   ├── components/                header, filters, cart line
│   ├── config/                    shop URLs (BASE_URL, API_URL)
│   ├── fixtures/                  fixtures and custom matchers
│   ├── pages/                     home (product list), product, cart, checkout, login, account
│   └── utils/                     money and text helpers, made-up guest data
└── tests/
    ├── health.setup.ts            runs before all other projects
    ├── api/                       products, catalog, carts, guest orders, login
    └── ui/                        search, sorting, filters, pagination, product details, cart, checkout, login
```

## Design decisions

- **Guest flows first, plus login.** Most tests cover what a guest can do: search, sort, filter, product pages, the cart and the checkout.
  The login tests use one demo customer and only read its data. The suite does not sign up or send real personal data.
- **Checkout with made-up data.** It uses an `example.com` email and "Cash on Delivery", so it needs no card details.
  Each full run places one order through the API and one in each browser project; the other checkout tests stop before that.
- **No wrong passwords for a real account.** The shop locks a customer after a few failed logins, and other people share the demo accounts.
  The negative login tests use a random email that no account has.
- **Credentials stay out of the code and the API log.** They come from the environment, and the API calls attached to a failed test hide the login body.
- **Test data comes from the API.** Toolshop is a shared public demo: other people change its data,
  and the shop re-seeds its database with new ids (it happened while these tests were written).
  Tests read products and categories from the API, or make carts through the API, and never hard-code ids or prices.
- **CI tests its own copy of the shop.** The public shop can be down, and its bot protection blocks a sign-in from GitHub's machines.
  The copy starts from the same code and products every time, so a red check points to a change in this repo, not to someone else's server.
  The commit of the shop is fixed in [shop/Dockerfile](shop/Dockerfile): change `SHOP_COMMIT` to test a newer version.
- **Schemas accept extra fields.** A new field in a response is a compatible change.
  A missing field or a wrong type breaks the contract and fails the test.
- **Local Chrome, all engines in CI.** Locally the suite runs on the installed Google Chrome, with desktop and mobile layouts.
  The Docker image adds Firefox and WebKit.

## Found while writing the tests

- `/products/search` returns `category` without `slug`, while `/products` and `/products/{id}` include it.
  The schema shows the difference (`SearchProductSchema`).
- The remove button in the cart has no text, no accessible name and no `data-test`. That is also a problem for screen-reader users.
- The product list sends its filters with the HTTP `QUERY` method and a JSON body, not as URL parameters.
- Products that other users create through the API can have `description` and `co2_rating` set to `null`,
  but the OpenAPI spec (v5.0.0) types both fields as strings. The GitLab pipeline caught this when such products appeared.
  The schema accepts `null` for these 2 fields, so shared demo data does not break the suite.
- In the checkout, "Proceed to checkout" can lose a click. The shop looks up the address twice, and the loading message of the second lookup
  moves the button 58 pixels down. When that happens during the click, the shop stays on the address step.
  The page object presses Enter on the button, because a key press does not depend on its position.
- `POST /payment/check` answers "Payment was successful" even to an empty request or an unknown payment method.
  So a UI test cannot use this message alone as proof of a payment: the checkout test also checks the invoice number.
