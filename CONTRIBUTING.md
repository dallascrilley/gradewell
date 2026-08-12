# Contributing to Gradewell

Thanks for helping improve Gradewell. This project is an API-side prompt evaluation framework for Claude (Anthropic Messages API). Browser/console automation is intentionally out of scope.

## Development setup

```bash
pnpm install
cp .env.example .env   # set ANTHROPIC_API_KEY for live API runs
pnpm typecheck
pnpm test
```

Live eval runs and LLM grading need a valid `ANTHROPIC_API_KEY`. Unit tests for deterministic graders and helpers do not.

## Workflow

1. Create a focused branch from `main`.
2. Keep changes scoped to one concern (grader, CLI, storage, docs).
3. Add or extend tests for behavior you change.
4. Run `pnpm typecheck` and `pnpm test` before opening a PR.
5. Prefer small PRs with a clear summary of what changed and how you verified it.

## Project layout

| Path | Role |
|------|------|
| `src/graders/` | Exact, string, regex, LLM, and composite graders |
| `src/eval-runner.ts` | Suite execution, cost estimation, version compare |
| `src/commands/` | CLI subcommands (`prompt`, `testcase`, `eval`, `results`) |
| `src/api/` | Anthropic client, retries, rate limiting, costs |
| `src/storage/` | JSON file persistence under `evals/` and `results/` |
| `src/optimizer/` | Optional iterative prompt improvement loop |

## Coding notes

- TypeScript ESM (`"type": "module"`), Node 20+.
- Prefer pure functions for grading logic so tests stay deterministic.
- Do not reintroduce Puppeteer or browser console automation (e.g. Puppeteer against console UIs).
- Never commit secrets, `.env`, session cookies, or API keys.

## Reporting issues

Use GitHub Issues for bugs and feature requests. Include:

- Gradewell version / commit
- Node and pnpm versions
- Minimal reproduction (suite JSON or CLI steps)
- Whether the failure is offline (grader) or live (API)

Security-sensitive reports: see [SECURITY.md](./SECURITY.md).
