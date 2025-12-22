# Workbench Browser E2E Smoke Test (Design)

## Objective
Design a minimal, reliable end-to-end smoke test for the Workbench browser automation flow: `login → generate prompt → generate testcases → run eval → export`. The test should default to headless execution using a previously saved session (cookies). If the session is missing or invalid, it should fall back to a headed, interactive login flow and continue in that same session. The primary goal is to validate that the Workbench automation primitives (AuthManager, BrowserManager, WorkbenchPage) can complete the happy path without adding new dependencies. The test should produce minimal, stable assertions (non-empty prompt fields, at least one testcase row, eval completed with at least one result, non-empty CSV) and capture debug artifacts on failure for quick diagnosis.

## Scope and Constraints
- In-scope: browser automation only, reusing existing Puppeteer-based modules in `src/browser/*`.
- Out-of-scope: adding a test runner (Vitest/Playwright), new dependencies, or schema changes.
- Requires human presence if login is needed (2-minute timeout in `AuthManager.login`).
- Must run in a single browser session to minimize state drift.

## Chosen Approach
Add a new CLI subcommand under `browser` (e.g., `browser e2e`). This aligns with the repository’s CLI-first architecture (`src/index.ts` wires subcommands) and keeps Workbench automation in one place. A single orchestration command avoids brittle multi-process shell scripts and does not require a new test runner.

## Architecture and Components
- **BrowserManager**: creates a Puppeteer browser/page, restores cookies, provides screenshot capture for debug.
- **AuthManager**: detects logged-in state and performs interactive login when needed.
- **WorkbenchPage**: encapsulates Workbench interactions (navigate, generate prompt/testcases, run eval, export CSV).
- **New CLI action**: orchestrates the end-to-end sequence in one session and handles fallback login.

## Data Flow
1. Start with a headless BrowserManager and launch a page.
2. Use AuthManager to check login status.
3. If not logged in, close headless browser and relaunch headed; perform interactive login and save session cookies.
4. Use WorkbenchPage to navigate to Workbench → Evaluate tab.
5. Generate prompt from a short description; capture system/user prompts.
6. Generate N testcases (default 1) and record variables.
7. Run eval, wait for completion, and capture results.
8. Export CSV and write to a debug output path.

## Error Handling and Debugging
- Wrap the entire flow in a try/catch.
- On any exception: capture screenshot + HTML via `BrowserManager.screenshot("e2e-error")`, log the error, exit non-zero.
- If login fails or times out, capture a screenshot and exit non-zero.
- Always attempt to close the browser in a finally block.

## Assertions (Minimal Sanity)
- `generated.systemPrompt` and `generated.userMessage` are non-empty.
- At least one testcase row exists after generation.
- `results.completed >= 1` after `runEval()`.
- Exported CSV content length > 0.

## Config and CLI Interface (Proposed)
- Command: `eval-cli browser e2e`
- Options:
  - `--headless` (default true) to prefer headless first
  - `--count <n>` default 1
  - `--description <text>` optional; default short description
  - `--output <path>` optional CSV output path (default `debug/workbench-e2e.csv`)

## Pseudocode (Intent-Level)
```
create browser manager (headless true)
launch browser
create auth manager
if not logged in:
  close browser
  create browser manager (headless false)
  login interactively
  if login fails: screenshot + exit 1
create workbench page
navigate to workbench
navigate to evaluate tab
generate prompt with description
assert prompt fields are non-empty
for i in 1..count:
  generate testcase
assert at least one testcase row exists
run eval
assert completed >= 1
export CSV
assert CSV not empty
write CSV to output path
close browser
print success summary
```

## Proving Command (Manual)
```
pnpm dev -- browser e2e --count 1
```

## Success Criteria
- Command completes without errors.
- CSV is produced and non-empty.
- Debug artifacts are produced on failure.
- No new dependencies added.
