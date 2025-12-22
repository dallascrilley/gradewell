# Anthropic Workbench Evaluation Framework

TypeScript framework for prompt evaluation with Anthropic Claude API.

## Setup

```bash
pnpm install
cp .env.example .env  # Add your ANTHROPIC_API_KEY
pnpm build
```

## CLI Usage

All commands support `--json` for machine-readable output.
Installed binary name: `eval-cli`. For local development, run via `pnpm dev -- <command>` or `pnpm start -- <command>`.

### Prompts

```bash
# Create a prompt with variables (use {{variable}} syntax)
eval-cli prompt create \
  -n "Customer Support" \
  -s "You are a helpful customer support agent for {{company}}." \
  -m "Customer: {{question}}"

# List all prompts
eval-cli prompt list

# Show prompt details
eval-cli prompt show <prompt-id>

# Update prompt (auto-increments version)
eval-cli prompt update <prompt-id> -s "New system prompt"

# Delete prompt
eval-cli prompt delete <prompt-id>
```

### Test Cases

```bash
# Generate test cases with Claude
eval-cli testcase generate \
  -p <prompt-id> \
  -d "Generate edge cases for customer complaints" \
  -c 10 \
  -s "Customer Support Eval"

# Add test cases from JSON file
eval-cli testcase add -s <suite-id> -f testcases.json

# List test cases in a suite
eval-cli testcase list -s <suite-id>

# Remove a test case
eval-cli testcase remove -s <suite-id> -t <testcase-id>
```

### Evaluations

```bash
# Create an eval suite
eval-cli eval create \
  -p <prompt-id> \
  -n "My Eval Suite" \
  --grading llm \
  --rubric "Evaluate for helpfulness and accuracy"

# Run an evaluation
eval-cli eval run <suite-id>

# Run with specific model
eval-cli eval run <suite-id> --model claude-3-5-haiku-20241022

# Compare results across prompt versions
eval-cli eval compare <suite-id> -v 1,2,3

# List all eval suites
eval-cli eval list

# Show suite details
eval-cli eval show <suite-id>
```

### Results

```bash
# List all results for a suite
eval-cli results list -s <suite-id>

# Show detailed result
eval-cli results show <result-id> -s <suite-id>

# Export results as CSV
eval-cli results export -s <suite-id> -o results.csv
```

### Browser Automation (Workbench UI)

Browser commands automate the Workbench UI for features not available via API.

```bash
# Log in to Anthropic Console (opens browser for manual login)
eval-cli browser login

# Check login status
eval-cli browser status

# Generate a prompt using Workbench's Claude-powered generator
eval-cli browser generate-prompt \
  -d "Create a customer support prompt for handling refund requests" \
  -n "Refund Handler"

# Sync local test cases to Workbench
eval-cli browser sync-eval -s <suite-id>

# Run evaluation in Workbench UI
eval-cli browser run-eval -s <suite-id>

# Generate test cases using Workbench
eval-cli browser generate-testcases -s <suite-id> -c 10

# Export results from Workbench
eval-cli browser export -o results.csv

# Compare prompt versions in Workbench
eval-cli browser compare -v 1,2,3

# Log out and clear session
eval-cli browser logout
```

## Test Case JSON Format

```json
{
  "testCases": [
    {
      "variables": {
        "company": "Acme Corp",
        "question": "How do I return an item?"
      },
      "expectedOutput": "return policy",
      "gradingCriteria": "Response should mention the 30-day return window"
    }
  ]
}
```

## Grading Types

- `exact_match`: Output must exactly match expectedOutput
- `string_match`: Check for required/forbidden substrings
- `regex`: Match against regex patterns
- `llm`: Claude-based grading with rubric (default)
- `composite`: Combine multiple grading strategies

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Required. Your API key | - |
| `DEFAULT_MODEL` | Default model for prompts | `claude-sonnet-4-20250514` |
| `GRADING_MODEL` | Model for LLM grading | `claude-3-5-sonnet-20241022` |
| `MAX_CONCURRENT_REQUESTS` | Rate limit | `5` |

## File Structure

```
evals/
  prompts/{id}.json    # Prompt definitions
  suites/{id}.json     # Eval suite configurations
results/
  {suite-id}/          # Results per suite
    {timestamp}.json   # Individual run results
```

## Programmatic Usage

```typescript
import { createPrompt, updatePrompt } from "./prompts/index.js";
import { runEval } from "./eval-runner.js";

// Create a prompt
const prompt = await createPrompt({
  name: "My Prompt",
  systemPrompt: "You are {{role}}.",
  userMessage: "{{question}}",
  model: "claude-sonnet-4-20250514",
});

// Run evaluation
const result = await runEval({
  suiteId: "my-suite",
  onProgress: (completed, total, tcResult) => {
    console.log(`${completed}/${total}: ${tcResult.passed ? "PASS" : "FAIL"}`);
  },
});

console.log(`Pass rate: ${result.summary.passed}/${result.summary.total}`);
```
