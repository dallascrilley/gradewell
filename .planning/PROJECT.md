# E2E Demo Speed Optimization

## Vision

The e2e-demo browser automation for the Anthropic Workbench currently takes ~8 minutes to run through its 9-step flow. A human performing the same steps manually can complete them in about 2 minutes. The goal is to eliminate unnecessary delays and bring automation speed in line with manual execution, without sacrificing reliability.

This matters because slow tests discourage frequent runs, slow down the feedback loop during development, and make the tool frustrating to use.

## Problem

The e2e-demo has accumulated defensive waits and delays that made sense during initial development but now represent pure overhead:

- **slowMo: 50ms** adds 50ms to every Puppeteer action. Across hundreds of actions, this alone contributes ~30+ seconds.
- **Fixed sleep delays** scattered throughout: 2s, 3s, 1.5s, 500ms for various "stability" reasons.
- **Slow polling intervals** (500ms) when checking for UI state changes - modern UIs react in <100ms.
- **Redundant waits** where the code waits for things that are already true.

Current run time: ~480 seconds (~8 minutes)
Target run time: ~120 seconds (~2 minutes)
Reduction needed: ~360 seconds (75% of current time)

## Success Criteria

How we know this worked:

- [ ] e2e-demo completes successfully in under 2.5 minutes (150 seconds)
- [ ] All 9 steps still function correctly (no regressions)
- [ ] Run 3 consecutive successful executions to verify stability
- [ ] No new flakiness introduced

## Scope

### Building
- Remove or drastically reduce slowMo setting
- Reduce fixed delay times to minimum safe values
- Decrease polling intervals from 500ms to 100ms
- Identify and remove redundant waits

### Not Building
- Claude API latency optimization (external, can't control)
- Login/auth flow automation (requires manual intervention by design)
- Parallel execution of steps (architectural change, out of scope)
- Profiling instrumentation (tune existing code, don't add tooling)

## Context

The e2e-demo flow automates the Anthropic Workbench console:

1. Check login status
2. Navigate to Workbench, create prompt
3. Generate prompt with Claude
4. Switch to Evaluate tab, generate test cases
5. Run evaluation
6. Grade test case outputs
7. Create version (gracefully skipped if unavailable)
8. Run version 2 eval (skipped if versioning unavailable)
9. Export results to CSV

Key files:
- `src/browser/index.ts` - BrowserManager with slowMo config
- `src/browser/workbench.ts` - WorkbenchPage with all wait logic
- `src/browser/selectors.ts` - TIMEOUTS constants
- `src/browser/utils.ts` - waitForCondition polling logic

Identified bottlenecks from code analysis:

| Source | Location | Current | Target |
|--------|----------|---------|--------|
| slowMo | index.ts:19 | 50ms | 0-10ms |
| Page load delay | workbench.ts:107 | 500ms | 100ms |
| Post-run delay | workbench.ts:392 | 2000ms | 300ms |
| CSV export delay | workbench.ts:491 | 3000ms | 500ms |
| Polling interval | workbench.ts:201,239 | 500ms | 100ms |
| Version wait | workbench.ts:765 | 1500ms | 300ms |

## Constraints

- **Reliability**: Must pass existing e2e flow - cannot introduce test failures
- **No breaking changes**: Keep the same public API for WorkbenchPage
- **Incremental**: Each change should be independently verifiable

## Decisions Made

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Target speed | ~2 minutes | Match human manual speed |
| Approach | Remove waste, keep safety margins | Speed with stability |
| Claude latency | Out of scope | External, uncontrollable |
| Login flow | Out of scope | Requires manual auth by design |

## Open Questions

- [ ] What's the minimum safe slowMo value? (0 may cause races)
- [ ] Can polling intervals go below 100ms without CPU spin?
- [ ] Are there waits that can be removed entirely vs reduced?

---
*Initialized: 2024-12-22*
