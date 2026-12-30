# Playwright + TypeScript test automation

[![Playwright tests](https://github.com/AlexSemena/playwright-portfolio/actions/workflows/playwright.yml/badge.svg)](https://github.com/AlexSemena/playwright-portfolio/actions/workflows/playwright.yml)
[![Nightly](https://github.com/AlexSemena/playwright-portfolio/actions/workflows/nightly.yml/badge.svg)](https://github.com/AlexSemena/playwright-portfolio/actions/workflows/nightly.yml)
[![GitLab pipeline](https://gitlab.com/AlexSemena/playwright-portfolio/badges/main/pipeline.svg)](https://gitlab.com/AlexSemena/playwright-portfolio/-/pipelines)
[![Allure report](https://img.shields.io/badge/Allure-live_report-brightgreen)](https://alexsemena.github.io/playwright-portfolio/)

UI and API tests for [Toolshop](https://practicesoftwaretesting.com), a demo shop made for test-automation practice.
I lead this project from zero with the help of AI agents: page objects, fixtures, API schema checks,
and a pipeline that starts its own copy of the shop for every run.

| | |
| --- | --- |
| **Tests** | 58: 32 for the API and 26 for the UI, plus a health check that runs first |
| **Browsers** | Chromium, Firefox, WebKit and a phone screen, so one full run gives 137 results |
| **Time** | about 4 minutes on GitHub, with the shop built from its source code |
| **Every night** | all tests 3 times without retries, to find flaky tests, and a [load test](load/guest-journey.ts) with 50 guests at the same time |
| **Planted bugs caught** | [9 of 9](https://github.com/AlexSemena/playwright-portfolio/pull/6). At first the tests caught 5, so the missing checks were added |
| **Bugs found in the shop** | [6, each with steps to repeat it](#bugs-found-in-the-shop) |

[![The Allure report: the list of tests on the left, the steps of the guest checkout test on the right](docs/images/allure-report.png)](https://alexsemena.github.io/playwright-portfolio/)

**[Open the live report](https://alexsemena.github.io/playwright-portfolio/)** of the last run on `main`, with the steps and the history of every test.

## What is tested

| Area | API | UI |
| --- | --- | --- |
| Product list | paging, category filter, 4 sort orders, unknown product | paging, category filter, 4 sort orders, product page |
| Categories and brands | category tree, brands | filter by category |
| Search | matches only, and no match is missing | matches only, no match is missing, no results |
| Cart | full life cycle, 5 kinds of wrong item, unknown cart | add, change the quantity, remove |
| Guest checkout | invoice and its total, missing and wrong fields | order from cart to invoice number, required fields, address lookup, payment method |
| Login | sign in, profile, sign out, rejected logins | sign in, sign out, unknown account, empty form, protected page |

Not covered: sign-up, favorites, the orders of a customer, the contact form, the admin pages, and card payments.

## Bugs found in the shop

| Bug | Severity |
| --- | --- |
| [The remove button in the cart has no name, and the keyboard cannot reach it](https://github.com/AlexSemena/playwright-portfolio/issues/14) | high for people who use a keyboard or a screen reader |
| ["Proceed to checkout" can lose a click while the address loads](https://github.com/AlexSemena/playwright-portfolio/issues/13) | medium |
| [`POST /payment/check` accepts an empty request and an unknown payment method](https://github.com/AlexSemena/playwright-portfolio/issues/12) | medium |
| [`GET /users/refresh` answers 500 instead of 401 without a valid token](https://github.com/AlexSemena/playwright-portfolio/issues/11) | low |
| [`description` and `co2_rating` can be `null`, but the spec says string](https://github.com/AlexSemena/playwright-portfolio/issues/10) | low |
| [`GET /products/search` returns the category without its `slug`](https://github.com/AlexSemena/playwright-portfolio/issues/9) | low |

## Who does what

I read, edit and approve the code in this repo, and I use separate AI agents to help me.

- **I decide** on the structure, the infrastructure, and the tools and libraries, for example Allure for the public report.
- **I decide** what to test and how much to cover.
- **I write the instructions** that the agents follow. They are in [AGENTS.md](AGENTS.md).
- **Claude Code writes code** for the tasks I give it. Its commits name it as co-author.
- **The [Code reviewer](.claude/agents/code-reviewer.md) reviews** every pull request since [#16](https://github.com/AlexSemena/playwright-portfolio/pull/16).
  It is a separate agent from the one that writes the code. Its findings are fixed before the merge, and it [keeps its lessons](.claude/agent-memory/code-reviewer/MEMORY.md) for the next review.
- **Codex gives a second opinion** on most pull requests. It is an agent from another company, so it notices other things.
- **I read the changes, edit them where needed, and approve** every pull request before it is merged.

The first version went straight to `main`. Since then, every change goes through a [pull request](https://github.com/AlexSemena/playwright-portfolio/pulls?q=is%3Apr+is%3Amerged).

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
npm run test:load       # the load test against this copy, about 1 minute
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

## What is inside

- **Fixtures** ([src/fixtures](src/fixtures/index.ts)): page objects, a typed API client, guest carts made through the API, and teardown that deletes the test data.
- **Page objects** ([src/pages](src/pages), [src/components](src/components)): pages own locators and actions, tests own assertions.
  Components handle the phone layout, so the same tests run on desktop and mobile with no `if`.
  Actions run inside `test.step`, so the report reads like a test case.
- **API schemas** ([src/api/schemas.ts](src/api/schemas.ts)): Zod gives the runtime check and the TypeScript type from one source.
- **Custom matchers** ([src/fixtures/matchers.ts](src/fixtures/matchers.ts)): `toMatchSchema` and `toHaveStatus`.
  Their messages show what is wrong, so a red CI run needs no rerun to understand it.
- **Two sources for the expected result**: most UI tests compare the page with the API. The search, filter and sort tests also check against the full catalog
  or the plain order of prices and names, so they catch a bug that the UI and the API share.
- **Reports**: [Allure 3](allurerc.mjs) on GitHub Pages for everyone. The Playwright HTML report, with traces and videos of failed tests, for debugging.
  A failed test also gets its API calls attached.
- **GitHub Actions** ([playwright.yml](.github/workflows/playwright.yml)): type check and lint, then the tests in Docker in 2 shards, then one merged report.
  Each shard builds [its own copy of the shop](shop) from one fixed commit, with a new database.
  A [small check](.github/workflows/public-shop.yml) runs the smoke tests against the public shop after each merge to `main` and every night.
- **Nightly run** ([nightly.yml](.github/workflows/nightly.yml)): the main workflow retries a failed test, so a flaky test can stay hidden.
  Every night all tests run 3 times without retries.
- **Load test** ([guest-journey.ts](load/guest-journey.ts)): [k6](https://grafana.com/docs/k6/latest/) sends 50 guests through the API at the same time, from the product list to a full cart.
  It fails when a request fails, when an answer is wrong, or when 95% of the answers of a step do not come within 100 ms.
  It can only reach our own copy of the shop: the public shop is someone else's server.
- **GitLab CI** ([.gitlab-ci.yml](.gitlab-ci.yml)): the same suite against the public shop, on the [GitLab mirror](https://gitlab.com/AlexSemena/playwright-portfolio).
- **AI workflow** ([docs/ai-workflow.md](docs/ai-workflow.md)): a [skill](.claude/skills/case-to-spec/SKILL.md) turns a [plain test case](test-cases/cart.md)
  into a [spec](tests/ui/cart.spec.ts) that follows the rules of this repo.
- **Code quality**: strict TypeScript and type-aware ESLint. A missing `await` fails the lint.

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

## Project structure

```text
.
├── .claude/agents/                the Code reviewer: reviews every pull request
├── .claude/skills/case-to-spec/   AI skill: test case -> spec
├── .github/workflows/             GitHub Actions: the main pipeline, the nightly run and the public shop check
├── .gitlab-ci.yml                 GitLab CI pipeline
├── Dockerfile, docker-compose.yml test runner image
├── playwright.config.ts           projects, reporters, traces
├── merge.config.ts, allurerc.mjs  merged reports and the public Allure report
├── shop/                          our own copy of the shop for CI: Dockerfile, compose file, nginx
├── load/                          k6 load test
├── scripts/                       cleans the Allure results before CI publishes them
├── docs/                          how the AI workflow works, images for this page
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

## License

The code in this repo is under the [MIT license](LICENSE). The shop is not part of it: its code is not here, and it has
[its own license](https://github.com/testsmith-io/practice-software-testing/blob/main/LICENSE).
