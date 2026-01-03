# Feature Brainstorm: Claude Anthropic Workbench

**Date:** 2026-01-02
**Focus:** Project-wide feature improvements
**Analyst:** Claude

---

## Focus Summary

### Purpose
The Claude Anthropic Workbench is a TypeScript CLI framework for prompt evaluation with the Anthropic Claude API. It provides:
- Prompt management with versioning and variables
- Test case generation and management
- Multiple grading strategies (exact match, regex, LLM-based)
- Browser automation for Workbench UI features not available via API
- Results export and version comparison

### Key Flows
1. **Prompt Creation** → Test Case Generation → Evaluation → Grading → Results Export
2. **Browser Automation** → Login → Generate Prompt → Sync/Run Eval → Export CSV
3. **Version Management** → Create Version → Run Eval → Compare Versions

### Constraints
- Relies on Anthropic API (rate limits, costs)
- Browser automation is fragile (UI changes)
- Local JSON file storage (no database)
- Single-user focused (no collaboration features)

### Risks/Unknowns
- Workbench UI selectors may break with updates
- No test coverage for graders or storage
- No observability (metrics, tracing)
- Limited error recovery in long-running evals

---

## Candidate Brainstorm (Unfiltered)

| # | Candidate | Category | Type | Notes |
|--:|-----------|----------|------|-------|
| 1 | Add streaming output during LLM grading | Conventional | DX | Show grading progress in real-time |
| 2 | Implement SQLite storage backend | Conventional | refactor | Replace JSON files for better querying |
| 3 | Add OpenTelemetry tracing | Conventional | observability | Trace eval runs end-to-end |
| 4 | Create interactive TUI dashboard | Creative | feature | Real-time eval monitoring |
| 5 | Add cost estimation before eval run | Conventional | feature | Prevent surprise bills |
| 6 | Implement eval result caching | Conventional | perf | Skip unchanged test cases |
| 7 | Add webhook notifications | Conventional | feature | Alert on eval completion |
| 8 | Create prompt template library | Creative | feature | Pre-built prompts for common use cases |
| 9 | Add A/B testing for prompts | Moonshot | feature | Statistical significance testing |
| 10 | Implement parallel browser sessions | Creative | perf | Speed up browser automation |
| 11 | Add LLM-as-judge calibration | Moonshot | feature | Reduce grading bias |
| 12 | Create VS Code extension | Creative | DX | Edit prompts with syntax highlighting |
| 13 | Add dependency on fewer packages | Conventional | refactor | Remove puppeteer for headless-only mode |
| 14 | Implement eval scheduling (cron) | Conventional | feature | Automated regression testing |
| 15 | Add golden dataset management | Conventional | feature | Curated test case sets |
| 16 | Create onboarding wizard | Conventional | DX | Guided first prompt creation |
| 17 | Add multi-model comparison | Creative | feature | Compare Claude vs other models |
| 18 | Implement prompt optimization loop | Moonshot | feature | Auto-improve prompts based on failures |
| 19 | Add accessibility for CLI output | Conventional | a11y | Screen reader support |
| 20 | Create Prometheus metrics exporter | Conventional | observability | Track eval trends over time |

---

## Scored Candidates

| # | Candidate | Impact | Effort | Expertise | Risk | Novelty | Priority |
|--:|-----------|-------:|-------:|----------:|-----:|--------:|----------|
| 1 | Streaming LLM grading output | 3 | 2 | 2 | 1 | 2 | 1.50 |
| 2 | SQLite storage backend | 4 | 3 | 3 | 2 | 2 | 1.33 |
| 3 | OpenTelemetry tracing | 4 | 3 | 3 | 1 | 3 | 1.33 |
| 4 | Interactive TUI dashboard | 4 | 4 | 3 | 2 | 4 | 1.00 |
| 5 | Cost estimation before run | 5 | 2 | 1 | 1 | 2 | 2.50 |
| 6 | Eval result caching | 4 | 3 | 2 | 2 | 2 | 1.33 |
| 7 | Webhook notifications | 3 | 2 | 2 | 1 | 2 | 1.50 |
| 8 | Prompt template library | 3 | 3 | 2 | 1 | 3 | 1.00 |
| 9 | A/B testing for prompts | 5 | 5 | 4 | 3 | 5 | 1.00 |
| 10 | Parallel browser sessions | 3 | 4 | 4 | 4 | 3 | 0.75 |
| 11 | LLM-as-judge calibration | 5 | 5 | 5 | 3 | 5 | 1.00 |
| 12 | VS Code extension | 4 | 4 | 3 | 2 | 4 | 1.00 |
| 13 | Reduce dependencies | 3 | 2 | 2 | 2 | 1 | 1.50 |
| 14 | Eval scheduling (cron) | 4 | 3 | 2 | 2 | 2 | 1.33 |
| 15 | Golden dataset management | 4 | 2 | 2 | 1 | 3 | 2.00 |
| 16 | Onboarding wizard | 4 | 2 | 2 | 1 | 2 | 2.00 |
| 17 | Multi-model comparison | 4 | 3 | 3 | 2 | 4 | 1.33 |
| 18 | Prompt optimization loop | 5 | 5 | 5 | 4 | 5 | 1.00 |
| 19 | CLI accessibility | 2 | 2 | 2 | 1 | 1 | 1.00 |
| 20 | Prometheus metrics | 3 | 3 | 3 | 1 | 3 | 1.00 |

---

## Top Improvements (Ranked)

| # | ID | Title | Cat. | Impact | Effort | Exp. | Risk | Novelty | Priority | Targets / Search |
|--:|:---|:------|:-----|-------:|-------:|-----:|-----:|--------:|---------:|:-----------------|
| 1 | IMP-001 | Add cost estimation before eval run | Conventional | 5 | 2 | 1 | 1 | 2 | 2.50 | `eval-runner.ts`, `anthropic.ts`, cost, estimate |
| 2 | IMP-002 | Add golden dataset management | Creative | 4 | 2 | 2 | 1 | 3 | 2.00 | `storage/`, `commands/testcase.ts`, golden, dataset |
| 3 | IMP-003 | Create onboarding wizard | Conventional | 4 | 2 | 2 | 1 | 2 | 2.00 | `index.ts`, `commands/`, wizard, init |
| 4 | IMP-004 | Add streaming LLM grading output | Conventional | 3 | 2 | 2 | 1 | 2 | 1.50 | `graders/llm.ts`, `eval-runner.ts`, stream |
| 5 | IMP-005 | Add webhook notifications | Conventional | 3 | 2 | 2 | 1 | 2 | 1.50 | `eval-runner.ts`, webhook, notify |
| 6 | IMP-006 | Reduce dependencies (headless mode) | Conventional | 3 | 2 | 2 | 2 | 1 | 1.50 | `package.json`, puppeteer, optional |
| 7 | IMP-007 | Add OpenTelemetry tracing | Conventional | 4 | 3 | 3 | 1 | 3 | 1.33 | `api/anthropic.ts`, `eval-runner.ts`, otel, trace |
| 8 | IMP-008 | Interactive TUI dashboard | Creative | 4 | 4 | 3 | 2 | 4 | 1.00 | `commands/`, ink, blessed, tui |
| 9 | IMP-009 | Prompt optimization loop | Moonshot | 5 | 5 | 5 | 4 | 5 | 1.00 | `eval-runner.ts`, `graders/`, optimize, auto |
| 10 | IMP-010 | CLI accessibility (a11y) | Conventional | 2 | 2 | 2 | 1 | 1 | 1.00 | `commands/`, aria, screen-reader |

---

## Epics

### EPIC-01: Developer Experience Improvements
**Goal:** Make the CLI more intuitive and reduce friction for new users
**Improvements:** IMP-003, IMP-004, IMP-010

### EPIC-02: Cost & Resource Management
**Goal:** Help users understand and control API costs
**Improvements:** IMP-001, IMP-006

### EPIC-03: Test Data Quality
**Goal:** Improve test case curation and reusability
**Improvements:** IMP-002

### EPIC-04: Observability & Integration
**Goal:** Add visibility into eval runs and integrate with external systems
**Improvements:** IMP-005, IMP-007

### EPIC-05: Advanced Automation
**Goal:** Push the boundaries of automated prompt engineering
**Improvements:** IMP-008, IMP-009

---

## Improvement Details

### IMP-001: Add cost estimation before eval run

**Epic:** EPIC-02
**Kind:** improvement
**Category:** Conventional
**Type:** feature
**Area:** backend
**Owner Role:** Fullstack

**Scope:**
Before running an evaluation, calculate and display the estimated API cost based on prompt length, test case count, and model pricing. Ask for confirmation if cost exceeds a threshold.

**Implementation Steps:**
1. Extract token counting from `anthropic.ts` into reusable utility
2. Add `estimateCost()` function that calculates tokens for all test cases
3. Integrate estimation into `runEval()` with optional confirmation prompt
4. Add `--dry-run` flag to show estimate without running
5. Add `--max-cost` flag to abort if estimate exceeds threshold

**Acceptance Criteria:**
- [ ] Running `eval run <suite> --dry-run` shows cost estimate without executing
- [ ] Confirmation prompt appears when cost > $1.00 (configurable)
- [ ] `--max-cost 0.50` aborts if estimate exceeds $0.50
- [ ] Cost estimate includes both prompt execution and LLM grading costs

**Test Plan:**
- Unit: `estimateCost()` function accuracy
- Integration: `--dry-run` flag behavior
- Location: `src/api/anthropic.test.ts`, `src/eval-runner.test.ts`

**Experiment:** none

---

### IMP-002: Add golden dataset management

**Epic:** EPIC-03
**Kind:** improvement
**Category:** Creative
**Type:** feature
**Area:** backend
**Owner Role:** Fullstack

**Scope:**
Allow users to mark high-quality test cases as "golden" and manage curated datasets that can be shared across eval suites.

**Implementation Steps:**
1. Add `golden: boolean` field to `TestCase` type
2. Create `golden` command group with `list`, `add`, `remove`, `export`, `import`
3. Add `--include-golden` flag to `testcase generate` to seed from golden set
4. Implement golden dataset export/import as portable JSON
5. Add golden test case weighting in eval scoring

**Acceptance Criteria:**
- [ ] `golden add -s <suite> -t <testcase>` marks a test case as golden
- [ ] `golden list` shows all golden test cases across suites
- [ ] `golden export -o golden.json` creates portable dataset
- [ ] Eval summary shows golden vs non-golden pass rates

**Test Plan:**
- Unit: Golden CRUD operations
- Integration: Export/import round-trip
- Location: `src/commands/golden.test.ts`, `src/storage/golden.test.ts`

**Experiment:**
- Category: creative
- Small Experiment: Create 5 golden test cases manually, verify export/import works
- Success Metric: Import preserves all test case fields exactly
- Rollback Plan: Delete `golden` command, remove field from schema

---

### IMP-003: Create onboarding wizard

**Epic:** EPIC-01
**Kind:** improvement
**Category:** Conventional
**Type:** DX
**Area:** frontend
**Owner Role:** Fullstack

**Scope:**
Add an `eval-cli init` command that guides new users through creating their first prompt, test cases, and eval suite with interactive prompts.

**Implementation Steps:**
1. Create `init` command with interactive prompt flow
2. Guide user through: API key setup → prompt creation → test case generation → first eval run
3. Detect existing config and offer to skip completed steps
4. Generate `.env` file if missing
5. Run sample evaluation and show results

**Acceptance Criteria:**
- [ ] `eval-cli init` starts interactive wizard
- [ ] Wizard creates working prompt + suite + test cases
- [ ] First-time users can complete full eval in under 5 minutes
- [ ] `--skip-api-check` flag for offline setup

**Test Plan:**
- Unit: Wizard state machine
- Integration: End-to-end wizard flow (mocked stdin)
- Location: `src/commands/init.test.ts`

**Experiment:** none

---

### IMP-004: Add streaming LLM grading output

**Epic:** EPIC-01
**Kind:** improvement
**Category:** Conventional
**Type:** DX
**Area:** backend
**Owner Role:** BE

**Scope:**
Show real-time streaming output during LLM grading so users can see grading reasoning as it's generated, rather than waiting for completion.

**Implementation Steps:**
1. Add `stream: true` option to Anthropic API calls in `graders/llm.ts`
2. Create streaming handler that buffers and displays tokens
3. Add `--stream` flag to `eval run` command
4. Handle streaming with rate-limited output to prevent terminal flooding
5. Gracefully degrade to non-streaming when unsupported

**Acceptance Criteria:**
- [ ] `eval run <suite> --stream` shows grading reasoning in real-time
- [ ] Streaming output includes clear delimiters between test cases
- [ ] Final result matches non-streaming output exactly
- [ ] No performance regression for non-streaming mode

**Test Plan:**
- Unit: Stream buffer handling
- Integration: Streaming vs non-streaming output parity
- Location: `src/graders/llm.test.ts`

**Experiment:** none

---

### IMP-005: Add webhook notifications

**Epic:** EPIC-04
**Kind:** improvement
**Category:** Conventional
**Type:** feature
**Area:** backend
**Owner Role:** BE

**Scope:**
Send HTTP webhook notifications when evaluations complete, fail, or exceed thresholds. Useful for CI/CD integration and alerting.

**Implementation Steps:**
1. Add `WEBHOOK_URL` and `WEBHOOK_SECRET` env vars
2. Create `webhooks.ts` module with `sendNotification()` function
3. Define webhook payload schema (eval result summary, suite info, pass/fail)
4. Add HMAC signing for webhook authentication
5. Integrate into `runEval()` completion handler
6. Add `--webhook` CLI flag to override env var

**Acceptance Criteria:**
- [ ] Webhook fires on eval completion with result summary
- [ ] Webhook includes HMAC signature in `X-Signature-256` header
- [ ] Failed webhook delivery retries 3 times with backoff
- [ ] `--no-webhook` flag disables notification

**Test Plan:**
- Unit: Payload construction, HMAC signing
- Integration: End-to-end with mock HTTP server
- Location: `src/webhooks.test.ts`

**Experiment:** none

---

### IMP-006: Reduce dependencies (headless mode)

**Epic:** EPIC-02
**Kind:** improvement
**Category:** Conventional
**Type:** refactor
**Area:** build
**Owner Role:** Fullstack

**Scope:**
Make Puppeteer an optional dependency for users who only need CLI/API features, reducing install size from ~400MB to ~10MB.

**Implementation Steps:**
1. Move `puppeteer` to `optionalDependencies` in package.json
2. Create lazy loader for browser module that fails gracefully
3. Add `--no-browser` install flag documentation
4. Show clear error message when browser commands used without Puppeteer
5. Update README with minimal vs full install options

**Acceptance Criteria:**
- [ ] `pnpm install --ignore-optional` skips Puppeteer
- [ ] Non-browser commands work without Puppeteer installed
- [ ] `browser login` shows helpful error if Puppeteer missing
- [ ] Package size under 15MB for minimal install

**Test Plan:**
- Unit: Lazy loader error handling
- Integration: Fresh install without optional deps
- Location: `src/browser/index.test.ts`

**Experiment:** none

---

### IMP-007: Add OpenTelemetry tracing

**Epic:** EPIC-04
**Kind:** improvement
**Category:** Conventional
**Type:** observability
**Area:** backend
**Owner Role:** BE

**Scope:**
Instrument eval runs with OpenTelemetry spans for end-to-end visibility. Export to Jaeger, Honeycomb, or other OTLP-compatible backends.

**Implementation Steps:**
1. Add `@opentelemetry/sdk-node` and `@opentelemetry/exporter-otlp-http` deps
2. Create `tracing.ts` module with configurable tracer initialization
3. Wrap `runEval()` in parent span with test case child spans
4. Add span attributes: model, token counts, latency, pass/fail
5. Add `--trace` flag and `OTEL_EXPORTER_OTLP_ENDPOINT` env var
6. Include trace ID in eval result for correlation

**Acceptance Criteria:**
- [ ] Eval runs create spans with hierarchical structure
- [ ] Spans include all relevant attributes (model, tokens, latency)
- [ ] Traces export to configured OTLP endpoint
- [ ] Tracing can be disabled with `--no-trace`

**Test Plan:**
- Unit: Span attribute population
- Integration: Trace export to mock collector
- Location: `src/tracing.test.ts`

**Experiment:** none

---

### IMP-008: Interactive TUI dashboard

**Epic:** EPIC-05
**Kind:** improvement
**Category:** Creative
**Type:** feature
**Area:** frontend
**Owner Role:** FE

**Scope:**
Build a terminal UI dashboard using Ink/React that shows real-time eval progress, historical trends, and allows keyboard-driven navigation.

**Implementation Steps:**
1. Add `ink` and `ink-table` dependencies
2. Create `dashboard` command with TUI layout
3. Implement live-updating progress bars for running evals
4. Add historical results view with pass rate trends
5. Enable keyboard shortcuts: `r` to re-run, `q` to quit, arrows to navigate
6. Support split-pane view for side-by-side comparison

**Acceptance Criteria:**
- [ ] `eval-cli dashboard` launches interactive TUI
- [ ] Live progress updates during eval runs
- [ ] Historical view shows last 10 runs with trends
- [ ] Keyboard navigation works as documented

**Test Plan:**
- Unit: Component rendering (ink-testing-library)
- Integration: TUI interaction flows
- Location: `src/commands/dashboard.test.tsx`

**Experiment:**
- Category: creative
- Small Experiment: Build static TUI with fake data, validate layout on different terminal sizes
- Success Metric: Renders correctly on 80x24 and 120x40 terminals
- Rollback Plan: Remove `dashboard` command, keep existing progress output

---

### IMP-009: Prompt optimization loop

**Epic:** EPIC-05
**Kind:** improvement
**Category:** Moonshot
**Type:** feature
**Area:** backend
**Owner Role:** BE

**Scope:**
Implement an automated prompt optimization loop that analyzes failed test cases, generates prompt improvements, and iteratively refines until pass rate improves or max iterations reached.

**Implementation Steps:**
1. Create `optimize` command that wraps eval-modify-eval cycle
2. Build failure analyzer that extracts common patterns from failed cases
3. Implement prompt modification suggestions using Claude
4. Add version creation after each successful improvement
5. Implement convergence detection (no improvement after N iterations)
6. Add guardrails: max iterations, max cost, min improvement threshold
7. Generate optimization report with before/after comparison

**Acceptance Criteria:**
- [ ] `eval optimize <suite> --max-iterations 5` runs optimization loop
- [ ] Creates new prompt versions automatically
- [ ] Stops when pass rate plateaus or max iterations reached
- [ ] Final report shows improvement trajectory

**Test Plan:**
- Unit: Failure pattern extraction
- Integration: Full optimization loop (with mocked API)
- Location: `src/optimize.test.ts`

**Experiment:**
- Category: moonshot
- Small Experiment: Run 3-iteration loop on simple prompt with obvious failure mode
- Success Metric: Pass rate improves by >10% from baseline
- Rollback Plan: Remove `optimize` command, document as experimental

---

### IMP-010: CLI accessibility (a11y)

**Epic:** EPIC-01
**Kind:** improvement
**Category:** Conventional
**Type:** a11y
**Area:** frontend
**Owner Role:** FE

**Scope:**
Improve CLI accessibility for screen reader users by adding structured output, reducing visual-only indicators, and supporting high-contrast mode.

**Implementation Steps:**
1. Add `--a11y` flag that enables accessible output mode
2. Replace emoji status indicators with text equivalents
3. Structure output with clear headers and sections
4. Add `--no-color` integration for high-contrast terminals
5. Ensure all progress indicators have text fallbacks

**Acceptance Criteria:**
- [ ] `--a11y` flag produces screen-reader-friendly output
- [ ] No information conveyed only through color/emoji
- [ ] Progress updates use percentage text, not spinners
- [ ] All output parseable by common screen readers

**Test Plan:**
- Unit: Output format validation
- Manual: Test with VoiceOver/NVDA
- Location: `src/commands/*.test.ts`

**Experiment:** none

---

## Rationale for #1: Cost Estimation

**IMP-001 (Cost estimation before eval run)** ranks highest because:

1. **Highest Impact/Effort ratio (2.50)**: Prevents surprise API bills with minimal implementation work. The token counting logic already exists in `anthropic.ts`.

2. **Low risk, high user value**: Every user benefits from knowing costs upfront. This is especially critical for large test suites or expensive models like Claude Opus.

3. **Foundation for other features**: Once cost estimation exists, it enables features like budget limits, cost tracking over time, and cost-aware model selection.

---

## Notes / Assumptions

1. **Token counting accuracy**: Estimates may differ from actual costs by 5-10% due to tokenization variations. Document this limitation.

2. **Puppeteer optionality**: Some CI environments may still need browser automation. Consider a `--browser-only` install option for those cases.

3. **TUI dashboard scope**: May need to limit to terminals with 256-color support for best experience.

4. **Prompt optimization safety**: The moonshot feature needs strong guardrails to prevent runaway API costs or prompt degradation.
