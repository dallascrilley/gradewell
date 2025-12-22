# Roadmap: E2E Demo Speed Optimization

## Overview

Reduce e2e-demo runtime from ~8 minutes to ~2 minutes by systematically removing unnecessary delays, optimizing polling intervals, and replacing fixed waits with event-based conditions. The work progresses from highest-impact single changes (slowMo) through granular optimizations (polling, delays) to validation.

## Domain Expertise

None (Puppeteer patterns documented in .planning/research/)

## Research Context

Pre-planning research was conducted for Puppeteer timing optimization. Key findings incorporated into phase planning:

**Source:** .planning/research/

**Key Ecosystem Choices:**
- Puppeteer v23.11.1 with slowMo=0 for headless automation (verified safe)
- polling: 100ms as optimal interval (low CPU, <100ms response latency)
- Event-based waits (waitForSelector, waitForFunction, waitForNetworkIdle)

**Architectural Patterns:**
- Replace fixed delays with condition-based waits
- Use polling: 'mutation' for DOM changes
- Combine waits with Promise.all() for parallel conditions

**Critical Pitfalls Addressed:**
- Race conditions after slowMo removal → Phase 3 adds proper event-based waits
- Hydration issues → Research patterns for interactive element detection
- Flakiness from blind delay removal → Phase 4 validation with 3+ runs

See .planning/research/*.md for full research findings.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Remove slowMo overhead (~15-20s savings)
- [x] **Phase 2: Polling** - Reduce polling intervals 500ms → 100ms
- [x] **Phase 3: Delays** - Replace fixed delays with condition-based waits
- [x] **Phase 4: Validation** - Test stability with 3+ consecutive runs

## Phase Details

### Phase 1: Foundation
**Goal**: Remove slowMo: 50 setting to eliminate artificial delays on every Puppeteer action
**Depends on**: Nothing (first phase)
**Research**: Unlikely (established pattern from research - slowMo=0 verified safe)
**Plans**: 1 plan

Plans:
- [x] 01-01: Change slowMo from 50 to 0 in BrowserManager config

### Phase 2: Polling
**Goal**: Reduce all polling intervals from 500ms to 100ms for faster condition detection
**Depends on**: Phase 1
**Research**: Unlikely (100ms interval verified optimal in research)
**Plans**: 1 plan

Plans:
- [ ] 02-01: Update polling intervals in workbench.ts wait patterns

### Phase 3: Delays
**Goal**: Replace fixed waitForTimeout delays with event-based condition waits
**Depends on**: Phase 2
**Research**: Unlikely (patterns documented in implementation.md)
**Plans**: TBD (2-3 plans depending on delay locations)

Plans:
- [ ] 03-01: Replace page load delay (500ms → condition wait)
- [ ] 03-02: Replace post-run and CSV export delays
- [ ] 03-03: Replace version creation delay

### Phase 4: Validation
**Goal**: Verify optimization success with stability testing
**Depends on**: Phase 3
**Research**: Unlikely (testing approach)
**Plans**: 1 plan

Plans:
- [ ] 04-01: Run 3+ consecutive e2e-demo executions, verify <2.5 min runtime

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 1/1 | Complete | 2025-12-22 |
| 2. Polling | 1/1 | Complete | 2025-12-22 |
| 3. Delays | 3/3 | Complete | 2025-12-22 |
| 4. Validation | 1/1 | Complete | 2025-12-22 |
