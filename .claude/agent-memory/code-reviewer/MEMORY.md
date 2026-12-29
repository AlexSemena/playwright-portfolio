# Memory of the Code reviewer

The `code-reviewer` agent reads this file before each review and updates it after. How it works: [code-reviewer.md](../../agents/code-reviewer.md).

**Merged pull requests read:** 1, 2, 3, 4, 5, 6, 7, 8, 15, 16

## Hot spots

Where the problems come from. Look here first.

| Place | Problems | Pull requests | Check first |
| --- | --- | --- | --- |
| Tests that stay green when the shop is wrong | 7 | 1, 5, 6 | Empty lists, an expected list from the same API, skipped tests |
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
- **Files that every pull request changes.** Try the merge of two branches that both change the file (16).

## Not a problem

- Page objects, components and the API client import `test` from `@playwright/test`. The fixtures import them, so the other way would be circular (2).
- The UI sign-in is skipped in the check of the public shop: its bot protection blocks GitHub's machines. The main pipeline runs it on its own copy (3, 8).

## Improvements

The agent proposes, the owner decides.

| Proposal | Why | State |
| --- | --- | --- |
| One helper that checks the status and the schema, and returns the typed body | Rule 7 was forgotten twice in one pull request. With the helper nobody has to remember it | open |
| Check the sort order over all pages in the API tests | They read page 1 only, so a shop that sorts inside each page passes | in 17, not merged yet |
| One command that prepares a review: it checks that the branch is from this repo, has the latest commit and contains `main`, and lists the comments that the memory does not know | The first two reviews with these instructions found 6 problems in them, and Codex found 1. A script does these steps the same way each time, and the text gets shorter | open |

## Track record

"Missed" is what Codex or the owner found after this agent approved. It should go down.

| Pull request | Code reviewer found (P1 + P2) | Missed |
| --- | --- | --- |
| 1, dry run on its first version | 4 | 0 of the 3 problems that Codex found. The first version of this agent missed 2 |
| 6, dry run before the Codex review | 5 | 0 of the 1 problem that Codex found |
| 15 | not reviewed by this agent | Codex found nothing |
| 16 | 6 | Not known. Codex found 1 problem before the first review, and had no credits left to check after the approval |
