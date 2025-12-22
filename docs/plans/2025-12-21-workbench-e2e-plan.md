# Workbench Browser E2E Smoke Test - Implementation Plan

**Epic:** claude-anthropic-workbench-bss
**Created:** 2025-12-21
**Status:** Planning

## Overview

Add a minimal, reliable end-to-end smoke test for the Workbench browser automation flow: login → generate prompt → generate testcases → run eval → export. Validates that the Workbench automation primitives (AuthManager, BrowserManager, WorkbenchPage) can complete the happy path without adding new dependencies.

## Task Overview

```
Epic: claude-anthropic-workbench-bss (Feature: Workbench Browser E2E Smoke Test)
├── Task 1: Add e2e command scaffold (claude-anthropic-workbench-t1w) - ready
├── Task 2: Implement session relaunch flow (claude-anthropic-workbench-fa6) - blocked by t1w
├── Task 3: Implement e2e orchestration flow (claude-anthropic-workbench-uxb) - blocked by fa6
└── Task 4: Add assertions and error handling (claude-anthropic-workbench-vr0) - blocked by uxb
```

## Tasks

### Task 1: Add e2e command scaffold with CLI options (claude-anthropic-workbench-t1w)
**Status:** ready
**Blocked by:** none

**Description:**
Add the 'browser e2e' subcommand to the existing browser command. This establishes the CLI interface and option parsing before implementing the orchestration logic.

**What to Build:**
- Modify `src/commands/browser.ts` to add 'e2e' subcommand
- Options: `--headless` (default true), `--count <n>` (default 1), `--description <text>` (default provided), `--output <path>` (default `debug/workbench-e2e.csv`)
- Initially just parse options and log them (stub implementation)

**Acceptance Criteria:**
- `pnpm dev -- browser e2e --help` shows command with all options
- `pnpm dev -- browser e2e` runs without crashing (can be a stub)
- Options are parsed and accessible in action handler

---

### Task 2: Implement session relaunch flow (claude-anthropic-workbench-fa6)
**Status:** blocked
**Blocked by:** claude-anthropic-workbench-t1w

**Description:**
Handle headless to headed browser fallback when login is needed.

**What to Build:**
- Check login status in headless mode using AuthManager
- If not logged in, close browser and relaunch in headed mode
- Perform interactive login and save session cookies
- Continue execution in the same session

**Acceptance Criteria:**
- When session is invalid, browser relaunches headed and allows interactive login
- After successful login, session is saved for future runs

---

### Task 3: Implement e2e orchestration flow (claude-anthropic-workbench-uxb)
**Status:** blocked
**Blocked by:** claude-anthropic-workbench-fa6

**Description:**
Implement the main workflow: navigate to workbench, generate prompt, generate testcases, run eval, export CSV.

**What to Build:**
- Use WorkbenchPage methods in sequence:
  1. `navigateToWorkbench()`
  2. `navigateToEvaluate()`
  3. `generatePrompt(description)` - capture system/user prompts
  4. Loop `generateTestCase()` for `--count` iterations
  5. `runEval()` - wait for completion
  6. `exportResultsCsv()` - write to output path

**Acceptance Criteria:**
- Full flow executes: prompt generated, testcases created, eval runs, CSV exported
- CSV file written to specified output path

---

### Task 4: Add assertions and error handling (claude-anthropic-workbench-vr0)
**Status:** blocked
**Blocked by:** claude-anthropic-workbench-uxb

**Description:**
Add minimal sanity assertions and debug artifact capture on failure.

**What to Build:**
- Assertions:
  - `generated.systemPrompt` and `generated.userMessage` are non-empty
  - At least one testcase row exists after generation
  - `results.completed >= 1` after `runEval()`
  - Exported CSV content length > 0
- Error handling:
  - Wrap entire flow in try/catch
  - On exception: capture screenshot + HTML via `BrowserManager.screenshot("e2e-error")`
  - Log error and exit non-zero
  - Always close browser in finally block

**Acceptance Criteria:**
- Assertions validate results, errors produce debug artifacts in `debug/` folder
- Exit code 0 on success, 1 on failure
- Debug artifacts saved with timestamp for quick diagnosis

---

## Validation Commands

After all tasks complete, verify with:
```bash
pnpm dev -- browser e2e --count 1
```

Expected outcomes:
- Command completes without errors
- CSV is produced at `debug/workbench-e2e.csv` and is non-empty
- Debug artifacts are produced only on failure

---
*Generated from Beads. Regenerate with: `bd --no-daemon show claude-anthropic-workbench-bss --full`*
