# Gradewell

Score and compare Claude prompts with repeatable, API-side eval suites.

Gradewell is a TypeScript CLI and library for defining prompts, test cases, and graders, then running them against the Anthropic Messages API. Results are versioned, comparable across prompt revisions, and exportable.

> Public release ships the **API-side eval framework only**. Console / Puppeteer automation is not included.


## Provenance

Gradewell is original TypeScript CLI/library work for API-side Claude prompt evaluation. It is not a wrapper around the Claude Console eval UI. Optional design notes under [`docs/references/`](docs/references/) are attributed third-party article snapshots, not product docs.

## Install

```bash
pnpm install
cp .env.example .env   # set ANTHROPIC_API_KEY
pnpm build
```

Requires Node.js 20+. Binary name after build/install: `gradewell`. For local development:

```bash
pnpm dev -- <command>
# or
pnpm start -- <command>
```

## Quickstart (API-side eval)

### 1. Create a prompt

Variables use `{{name}}` syntax.

```bash
gradewell prompt create \
  -n "Customer Support" \
  -s "You are a helpful support agent for {{company}}." \
  -m "Customer: {{question}}"
```

Note the prompt id from the output.

### 2. Create an eval suite

```bash
gradewell eval create \
  -p <prompt-id> \
  -n "Support smoke suite" \
  --grading string_match
```

Or use LLM grading with a rubric:

```bash
gradewell eval create \
  -p <prompt-id> \
  -n "Support quality suite" \
  --grading llm \
  --rubric "Helpful, accurate, and concise. Mentions company policy when relevant."
```

### 3. Add test cases

From a JSON file:

```bash
gradewell testcase add -s <suite-id> -f testcases.json
```

`testcases.json` shape:

```json
{
  "testCases": [
    {
      "variables": {
        "company": "Acme Corp",
        "question": "How do I return an item?"
      },
      "expectedOutput": "30-day return window",
      "gradingCriteria": "Mentions the return window and next steps"
    }
  ]
}
```

Or generate candidates with Claude (uses the API):

```bash
gradewell testcase generate \
  -p <prompt-id> \
  -d "Edge cases for refund and shipping complaints" \
  -c 10 \
  -s "Support smoke suite"
```

### 4. Run the suite

```bash
# Optional: estimate cost without calling the model
gradewell eval run <suite-id> --dry-run

gradewell eval run <suite-id>
gradewell eval run <suite-id> --model claude-3-5-haiku-20241022
```

### 5. Inspect and compare

```bash
gradewell results list -s <suite-id>
gradewell results show <result-id> -s <suite-id>
gradewell results export -s <suite-id> -o results.csv

# After editing the prompt (new version), re-run and compare
gradewell eval compare <suite-id> -v 1,2
```

All commands accept `--json` for machine-readable output.

## Grading types

| Type | Behavior |
|------|----------|
| `exact_match` | Trimmed output must equal `expectedOutput` |
| `string_match` | Required / forbidden substrings (case-insensitive) |
| `regex` | Match `pattern` (optional `flags`) |
| `llm` | Claude grades against a rubric (default when creating suites with `--grading llm`) |
| `composite` | Combine graders with `and` / `or` logic and optional weights |

Deterministic graders (`exact_match`, `string_match`, `regex`, and composites of those) need no API key. LLM grading and suite execution against Claude do.

## Environment

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Required for live API calls | — |
| `DEFAULT_MODEL` | Default model for prompts | `claude-sonnet-4-20250514` |
| `GRADING_MODEL` | Model for LLM grading | `claude-3-5-sonnet-20241022` |
| `MAX_CONCURRENT_REQUESTS` | Concurrent API calls | `5` |

## Data layout

```
evals/
  prompts/{id}.json    # Prompt definitions
  suites/{id}.json     # Eval suite configurations
results/
  {suite-id}/
    {timestamp}.json   # Individual run results
```

## Programmatic usage

```typescript
import { createPrompt } from "./prompts/index.js";
import { runEval } from "./eval-runner.js";
import { gradeOutput } from "./graders/index.js";

const prompt = await createPrompt({
  name: "My Prompt",
  systemPrompt: "You are {{role}}.",
  userMessage: "{{question}}",
  model: "claude-sonnet-4-20250514",
});

const result = await runEval({
  suiteId: "my-suite",
  onProgress: (completed, total, tcResult) => {
    console.log(`${completed}/${total}: ${tcResult.passed ? "PASS" : "FAIL"}`);
  },
});

console.log(`Pass rate: ${result.summary.passed}/${result.summary.total}`);
```

## Development

```bash
pnpm typecheck
pnpm test
```

CI runs typecheck and unit tests on push/PR. See [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).

See also [docs/](docs/README.md).

## License

MIT — see [LICENSE](./LICENSE).
