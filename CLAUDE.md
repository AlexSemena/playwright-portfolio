@AGENTS.md

Claude Code reads this file. The rules are in AGENTS.md, so other AI tools use the same rules.

Skill for this repo: `/case-to-spec <test-case file> [case id]` turns a plain test case into a Playwright spec.
See `.claude/skills/case-to-spec/SKILL.md` and `docs/ai-workflow.md`.

Agent for this repo: `code-reviewer` reviews each pull request before Codex. Start it with the pull request number only.
See `.claude/agents/code-reviewer.md` and "Review of a pull request" in AGENTS.md.
