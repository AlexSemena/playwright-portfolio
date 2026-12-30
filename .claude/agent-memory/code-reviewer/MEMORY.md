# Memory of the Code reviewer

The `code-reviewer` agent reads this file before each review and updates it after. How it works: [code-reviewer.md](../../agents/code-reviewer.md).

**Merged pull requests read:** 1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17, 18

## Hot spots

Where the problems come from. Look here first.

| Place | Problems | Pull requests | Check first |
| --- | --- | --- | --- |
| Tests that stay green when the shop is wrong | 9 | 1, 5, 6, 18 | Empty lists, an expected list from the same API, skipped tests, answers from the cache |
| API answers without a schema check | 2 | 1 | Error and sign-out answers, not only the good ones |
| More than one page of results | 1 | 6 | Do both sides of a comparison read all pages? |
| Instructions and docs for the agents | 7 | 16 | Run each command as written, search for each name, think of two open pull requests and of a fork |

## Lessons

- **Empty list.** An empty list is always sorted and has no wrong items. Check the length before the order or a filter (5).
- **Same source.** A UI test that takes its expected list from the API misses a bug that both share. Build the list from the full catalog, or from a plain rule such as A to Z (6).
- **Same products on both sides.** `allProducts()` leaves out rentals, but the search returns them. `PRODUCT_LIST_DEFAULTS` also filters by price (6, dry run).
- **In order is not complete.** A sorted list that lost its last page is still in order. Compare its ids with those of the same list without the sort (17).
- **Page 1 only.** `products()`, `searchResults()` and `homePage.names()` read one page of 9. If the shop's data grows, a comparison with the full catalog fails on a correct shop (6).
- **Skipped is not passed.** Without the customer account the sign-in tests are skipped and the run is green. Ask for a run with 0 skipped (1).
- **Every answer has a body.** Rule 7 also covers rejected logins, the sign-out and a revoked token. An exact `toEqual` does not replace the schema (1).
- **Passwords in reports.** `fill(password)` puts the value in a step title, also when the test passes, and a trace keeps the login request (1, dry run).
- **Read the reason of a rule.** A rule can be for specs only. Look at how the other files of the same kind do it before you report it (2).
- **Commands in a text.** Read what each command sets. `shop:up` starts the private shop, but only `test:shop` points the tests at it. `test:shop` sets `API_URL` itself, so it ignores a fake API that you set: use `npx playwright test` for that, and check that the fake API got calls (16).
- **`API_URL` is for the tests only.** The browser calls the API address that is built into the shop's website. A fake API behind `API_URL` changes only the expected values of a UI test, so the test fails also when it would miss the real bug (16).
- **Names in another file.** When a text points to a heading or a field of another file, search for it there (16).
- **The same claim in two files.** `README.md`, `AGENTS.md` and `docs/ai-workflow.md` all describe the review flow. When one changes, search the others for the same claim (17).
- **Settings outside the repo.** No file shows them. Look at what really happened on the pull request: the summary comment of Codex says what started its review (16).
- **Answers from the cache.** The shop keeps the product list, a search and a product page for 5 minutes. When all users of a load test ask for the same thing, the database is asked once. Plant a slow query inside the shop's `remember(...)`, because a delay in front of the shop does not show this. Start with an empty cache, and count the answers that miss it: a limit on 95% of the answers sees them only when they are more than 5% (18).
- **Random choices.** When a test picks its data at random, a rare choice can fail on a correct shop, and 20 green runs may never pick it. List every value that it can pick, and ask a healthy shop for each one (18).
- **The name of a check.** Compare each word of the name with the code. "Cart has 2 of the product" looked only at the quantity, so a wrong product passed (18).
- **A second shop.** When a shop already runs on this machine, start your own one next to it to plant bugs: another `--project-name`, and an override file outside the repo with `ports: !reset []` (18).
- **Files that every pull request changes.** Try the merge of two branches that both change the file (16).

## Not a problem

- Page objects, components and the API client import `test` from `@playwright/test`. The fixtures import them, so the other way would be circular (2).
- The UI sign-in is skipped in the check of the public shop: its bot protection blocks GitHub's machines. The main pipeline runs it on its own copy (3, 8).

## Improvements

The agent proposes, the owner decides.

| Proposal | Why | State |
| --- | --- | --- |
| One helper that checks the status and the schema, and returns the typed body | Rule 7 was forgotten twice in one pull request. With the helper nobody has to remember it | open |
| Check the sort order over all pages in the API tests | They read page 1 only, so a shop that sorts inside each page passes | done in 17 |
| One command that prepares a review: it checks that the branch is from this repo, has the latest commit and contains `main`, and lists the comments that the memory does not know | The first two reviews with these instructions found 6 problems in them, and Codex found 1. A script does these steps the same way each time, and the text gets shorter | open |
| One command that plants a bug with a name in the private shop, runs one spec, and takes the bug out | Pull requests 6, 16, 17 and 18 each did this by hand, with tools that were thrown away. "Tests that stay green when the shop is wrong" is still the biggest hot spot | open |

## Track record

"Missed" is what Codex or the owner found after this agent approved. It should go down.

| Pull request | Code reviewer found (P1 + P2) | Missed |
| --- | --- | --- |
| 1, dry run on its first version | 4 | 0 of the 3 problems that Codex found. The first version of this agent missed 2 |
| 6, dry run before the Codex review | 5 | 0 of the 1 problem that Codex found |
| 15 | not reviewed by this agent | Codex found nothing |
| 16 | 6 | Not known. Codex found 1 problem before the first review, and had no credits left to check after the approval |
| 17 | 0 | 0. Codex found nothing |
| 18 | 2 | 0. Codex found nothing |
