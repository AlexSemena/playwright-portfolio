# AI workflow: from a plain test case to a Playwright spec

I use AI coding tools every day. This page shows one workflow from this repo:
a plain test case goes in, and a reviewed Playwright spec comes out.
The [README](../README.md#who-does-what) says who does what in the whole repo.

## The loop

1. **Write the case.** A plain test case goes into `test-cases/`: preconditions, steps, expected results.
   It reads like a case in a test management tool. Example: [test-cases/cart.md](../test-cases/cart.md).
2. **Run the skill.** In Claude Code: `/case-to-spec test-cases/cart.md TC-CART-04`.
   The skill is in [.claude/skills/case-to-spec/SKILL.md](../.claude/skills/case-to-spec/SKILL.md).
3. **The agent maps the case to the framework.**
   - Preconditions become fixtures and API data (`api`, `guestCart`).
   - Steps become page-object methods. The agent adds a method only when one is missing.
   - Expected results become assertions in the test.
4. **The agent proves it.** It runs the new test on desktop and mobile 20 times, then the type check and lint.
5. **I read the result** like a pull request from a teammate (checklist below), edit it where needed, and approve it before it is merged.

The agent follows the same rules as people: [AGENTS.md](../AGENTS.md), ESLint and the TypeScript type check.
Because the rules live in the repo, they also work for other tools that read AGENTS.md (Codex, Cursor, Copilot).

## Review checklist

- Every expected result in the case has an assertion. No assertion became weaker to make the test pass.
- Preconditions come from fixtures or the API, not from hard-coded ids or prices.
- New locators follow the locator order in AGENTS.md: role, label, text, `data-test`, and CSS only with a reason.
- The test has no sleeps, no `force: true` and no `if` on the screen size.
- The test passes 20 times in a row on `chromium` and `mobile`.

## Two reviews before mine

The agent that writes the code does not review it. A pull request goes through two other agents first. Codex is skipped only when I say so, for example when its credits are used up:

```mermaid
flowchart LR
  PR[Draft pull request] --> CR{Code reviewer}
  CR -- comments --> Fix[Fix and push]
  Fix --> CR
  CR -- approved --> Codex{Codex}
  Codex -- comments --> Fix
  Codex -- no problems --> Me[I read it and decide]
```

1. **The Code reviewer** ([code-reviewer.md](../.claude/agents/code-reviewer.md)) starts with an empty context: it sees the pull request, not the conversation that produced it.
   It checks that the tests can fail, that the text is true and that the rules are followed. Then it posts comments with a level (P1, P2, P3) and a verdict.
   GitHub does not let an account approve its own pull request, so the verdict is in the text of the review.
2. **Codex** gets the pull request only after that approval, when the draft is marked as ready. It is a different model from a different company, so it has other blind spots.

**The Code reviewer learns.** Its [memory](../.claude/agent-memory/code-reviewer/MEMORY.md) is a file in this repo. Before each review it reads the new comments, also those from Codex and from me.
What it missed becomes a check for the next time, a wrong comment goes on the "not a problem" list, and places with many problems move up.
When the same mistake comes back, it proposes a lasting fix, for example a helper or a lint rule, and I decide.

Before its first use, the agent ran on two old pull requests (1 and 6) without seeing their comments. The first version found 2 of the 4 real problems that Codex had found there.
Its instructions were changed because of that, and in the next run on pull request 1 it found the other 2 as well.

## Example in this repo

- Input: [test-cases/cart.md](../test-cases/cart.md), cases TC-CART-01 to TC-CART-03.
- Output: [tests/ui/cart.spec.ts](../tests/ui/cart.spec.ts). The case ids are in the test titles and in annotations,
  so the HTML report links every test back to its case.
- New framework parts from this work: `CartPage`, `CartLineComponent` and the `guestCart` fixture,
  which makes a cart through the API so the UI test starts on the cart page.
- What the work found: the remove button in the cart has no text, no accessible name and no `data-test`.
  The page object uses a CSS class there and says why in a comment.
- TC-CART-04 is not automated yet. Run the skill on it to see the loop end to end.

## Limits

- The agent can misread a case. The human review is the gate, not the agent.
- The reviewing agents can miss a problem too. Two approvals from agents do not merge anything.
- The agent needs the live shop to check new locators, so it does not work offline.
- If the shop and the case disagree, the agent must stop and report a possible bug. The review checks that it did not "fix" the expectation.
