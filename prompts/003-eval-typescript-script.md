# TypeScript Eval Script: Create & Test Prompt Evaluations

<objective>
Build a TypeScript CLI script that enables LLM agents to easily create, run, and export prompt evaluations from the Anthropic Workbench. The script automates the full eval lifecycle: configuration input → prompt creation → test case generation → evaluation execution → multi-format result export.

This is for personal prompt testing and iteration, enabling rapid experimentation with different system prompts, messages, and variable combinations.
</objective>

<context>
@initial.md
@docs/01-develop-tests.md
@docs/02-eval-tool.md

UI Reference Flow: `/Users/dallascrilley/Code/claude-anthropic-workbench/Anthropic prompt evals Workbench - create initial eval.js`

Tech Stack:
- TypeScript 5.x
- Node.js 18+
- Puppeteer (browser automation)
- Anthropic API (Claude for test case generation)
- JSON configuration format

User Flow: Agent provides JSON config → Script validates → Creates/generates eval → Runs tests → Exports results in multiple formats
</context>

<requirements>
**1. Configuration Input (JSON Format)**
- Accept JSON files with this structure:
  ```json
  {
    "name": "eval_name",
    "system_prompt": "You are...",
    "message_template": "Message with {{variable}}",
    "variables": ["variable1", "variable2"],
    "example_test_cases": [
      {"variable1": "value1", "variable2": "value2", "expected_output": "..."}
    ],
    "eval_criteria": {
      "method": "code-based|llm-based",
      "rules": ["rule1", "rule2"]
    },
    "generate_test_cases": {
      "enabled": true,
      "count": 10,
      "diversity_focus": "variation types"
    }
  }
  ```

**2. API vs Browser Automation Logic**
- FIRST: Check if Anthropic Workbench exposes a REST API endpoint
  - If API available: Use it for eval operations (faster, more reliable)
  - If API unavailable: Fall back to Puppeteer browser automation following the UI reference flow
- Log which approach is being used

**3. Test Case Generation**
- Use Claude API (gpt-4o or similar) to generate diverse test cases
- Input: Existing example test cases + eval criteria
- Output: Generated variations with different variable combinations
- Default: Generate 10 test case variations if `count` not specified
- Follow eval principles: Task-specific, high volume, realistic scenarios (from docs/01-develop-tests.md)

**4. Eval Execution**
- Fill message template with variable values
- Submit to Workbench (via API or browser)
- Capture response output

**5. Grading/Evaluation**
- **Code-based grading** (default, V1):
  - Exact string matching: `output === expected`
  - Substring matching: `output.includes(expected_substring)`
  - Regex matching: `output.match(pattern)`
- **LLM-based grading** (optional, for complex criteria):
  - Use Claude to evaluate if output meets criteria
  - Provide rubric from config
  - Return structured score (correct/incorrect or numeric scale)

**6. Result Export (All Formats)**
- **Console Output**: Formatted summary (success rate, failed cases, metrics)
- **JSON Export**: Complete results with metadata, timestamps, all grading details
  - Save to: `./eval-results/[name]-[timestamp].json`
- **CSV Export**: Tabular format for spreadsheet analysis
  - Save to: `./eval-results/[name]-[timestamp].csv`
- **HTML Report**: Visual summary with:
  - Pass/fail breakdown
  - Test case details
  - Performance metrics
  - Save to: `./eval-results/[name]-[timestamp].html`

**7. CLI Interface**
- Command: `npm run eval <config.json>`
- Example: `npm run eval ./evals/system-prompt-v1.json`
- Output: Results saved to `./eval-results/` automatically
- Arguments:
  - `--format json|csv|html|all` (default: all)
  - `--verbose` (detailed logging)
  - `--dry-run` (validate config, don't execute)

**8. Error Handling & Recovery**
- Validate JSON config against schema before execution
- Graceful handling of API rate limits (exponential backoff, retry logic)
- Puppeteer navigation failures: Retry up to 3 times with clear error messages
- Invalid variable interpolation: Clear error showing which variables are missing
- Log all errors to console + `./eval-results/errors.log`

**9. Project Structure**
```
├── src/
│   ├── index.ts                    # CLI entry point
│   ├── types.ts                    # TypeScript interfaces
│   ├── config-validator.ts         # JSON schema validation
│   ├── api-client.ts               # Anthropic API wrapper
│   ├── test-case-generator.ts      # Claude-powered test generation
│   ├── workbench-automation.ts     # Puppeteer automation OR API calls
│   ├── grading-engine.ts           # Code-based & LLM-based grading
│   ├── result-exporter.ts          # JSON, CSV, HTML export
│   └── utils.ts                    # Helpers (logging, retry logic, etc.)
├── prompts/
│   └── generate-test-cases.md      # System prompt for test case generation
├── evals/
│   └── example-config.json         # Example eval configuration
├── eval-results/                   # Output directory (auto-created)
├── package.json
├── tsconfig.json
└── README.md
```
</requirements>

<implementation>
**Approach & Patterns:**

1. **Separation of Concerns**: Each module handles one responsibility (config validation, API calls, browser automation, grading, export)

2. **API-First, Browser-Fallback**: Check for Workbench API first; gracefully degrade to Puppeteer if unavailable

3. **Reusable Test Case Generator**: Leverage Claude's ability to generate high-quality, diverse test cases from examples (following eval best practices from docs)

4. **Flexible Grading**: Support both code-based (fast, deterministic) and LLM-based (complex, subjective) grading in a pluggable way

5. **Multi-format Export**: Single result object exported to all formats (JSON → derived CSV/HTML)

6. **Error as First-Class**: Clear error messages at each step, with recovery strategies for transient failures

**Avoid:**
- Hardcoding API endpoints (use environment variables)
- Mixing Puppeteer and API logic (clearly separate concerns)
- Silent failures (log everything, especially errors)
- Manual string interpolation for security (use templating library or validation)
</implementation>

<constraints>
- Must use TypeScript with strict mode enabled
- All API calls must include proper authentication via `ANTHROPIC_API_KEY` env var
- Puppeteer must run with headless mode by default (`--no-sandbox` if needed for CI environments)
- Test case generation must NOT modify the original config file
- All timestamps in ISO 8601 format for consistency
- Results directory must be created automatically if it doesn't exist
- Support both relative and absolute paths for config files
- Never log sensitive data (API keys, prompt content in error messages—sanitize before logging)
</constraints>

<output>
Create the following files:

**Core Implementation:**
- `./src/index.ts` — Main CLI entry point with argument parsing and orchestration
- `./src/types.ts` — TypeScript interfaces for Config, TestCase, Result, etc.
- `./src/config-validator.ts` — JSON schema validation and config initialization
- `./src/api-client.ts` — Wrapper for Anthropic API (test case generation, LLM grading)
- `./src/test-case-generator.ts` — Generate diverse test cases using Claude
- `./src/workbench-automation.ts` — API calls OR Puppeteer automation (determined at runtime)
- `./src/grading-engine.ts` — Code-based and LLM-based evaluation logic
- `./src/result-exporter.ts` — Export results as JSON, CSV, HTML
- `./src/utils.ts` — Logging, retry logic, formatting helpers

**Configuration & Supporting Files:**
- `./prompts/generate-test-cases.md` — System prompt for Claude to generate test cases
- `./evals/example-config.json` — Example eval configuration showing all options
- `./package.json` — Update with scripts: `"eval": "ts-node src/index.ts"`
- `./tsconfig.json` — TypeScript configuration (strict mode, ES2020 target)
- `./README.md` — Usage guide, examples, and architecture overview

**Generated at Runtime:**
- `./eval-results/[name]-[timestamp].json` — Detailed results
- `./eval-results/[name]-[timestamp].csv` — Spreadsheet format
- `./eval-results/[name]-[timestamp].html` — Visual report
- `./eval-results/errors.log` — Error log

Ensure all files follow the coding standards in the project's CLAUDE.md.
</output>

<verification>
Before declaring the implementation complete, verify:

1. **CLI Works**: Run `npm run eval ./evals/example-config.json` successfully and outputs results
2. **All Formats Export**: Check that JSON, CSV, and HTML files are created in `./eval-results/`
3. **Test Case Generation**: Verify that generated test cases are diverse and relevant to the eval
4. **Error Handling**: Test invalid JSON config and verify clear error message (not a crash)
5. **API vs Puppeteer**: Verify script correctly detects which approach to use and logs decision
6. **Grading Works**: Run a complete eval and verify both code-based and LLM-based grading (if enabled)
7. **TypeScript Strict**: Confirm `npx tsc --noEmit` passes with no errors
8. **Code Quality**: Ensure no console.log statements outside of intentional logging; use logger utility

**Success command**:
```bash
npm run eval ./evals/example-config.json --verbose && \
ls -la ./eval-results/ && \
cat ./eval-results/errors.log 2>/dev/null || echo "No errors"
```

Should output: Results summary, list of exported files, and clean completion.
</verification>

<success_criteria>
- ✅ Script accepts JSON config and runs without errors
- ✅ Test cases are generated with diversity and follow eval best practices
- ✅ Results exported to all formats (JSON, CSV, HTML) with correct data
- ✅ Grading engine correctly evaluates test cases against criteria
- ✅ Clear CLI feedback (progress, results, errors)
- ✅ Code is well-organized, typed, and follows project conventions
- ✅ Ready for LLM agents to use: JSON in → Results out
</success_criteria>
