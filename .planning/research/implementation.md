# Implementation: E2E Demo Speed Optimization

**Purpose:** Current Puppeteer API patterns for Claude Code to use
**Researched:** 2025-12-22
**Sources:** Official Puppeteer v24+ documentation and 2024-2025 best practices

---

## slowMo Configuration

### Current Pattern (2025)

The `slowMo` setting is **only for debugging/visual observation**. In production e2e tests, use `slowMo: 0` (the default):

```typescript
// For production e2e tests (CI/local test runs)
const browser = await puppeteer.launch({
  headless: true,
  slowMo: 0,  // No artificial delay - default
});

// For debugging (observing browser actions)
const browser = await puppeteer.launch({
  headless: false,
  slowMo: 250,  // Visible but still fast enough to debug
});
```

### NOT This (Wasteful)

```typescript
// This adds 50ms artificial delay to EVERY browser action
const browser = await puppeteer.launch({
  slowMo: 50,  // Toxic in production tests
});
// Why wrong: 50ms × 100+ interactions = 5+ seconds wasted per test
```

### Key Points

- `slowMo: 0` is **the correct default** for production e2e tests
- `slowMo` affects ALL browser actions (click, type, navigate, etc.)
- Use only for **interactive debugging** with `headless: false`
- Typical debugging value: `slowMo: 250` (still fast, visually observable)

---

## Replacing Fixed Delays

### Current Pattern (2025): Event-Based Waiting

```typescript
// GOOD: Wait for actual condition (fastest possible)
await page.waitForSelector('.modal-success', {
  timeout: 5000  // Give it 5 seconds max
});
// Returns immediately once element appears, no artificial delay

// GOOD: Wait for state change in loaded page
await page.waitForFunction(
  () => document.querySelector('.loader') === null,
  { timeout: 5000 }
);
// Polls until condition true, returns immediately

// GOOD: Wait for network activity to complete
await page.waitForNetworkIdle({
  idleTime: 500,  // 500ms of no network traffic
  timeout: 10000
});
// Ideal for SPA navigation or data fetching
```

### NOT This (Deprecated/Wasteful)

```typescript
// DEPRECATED: waitForTimeout removed in v22+
await page.waitForTimeout(2000);  // TypeError in Puppeteer v22+
// Why wrong: Fixed delay wastes time when action completes faster

// WRONG: Sleep pattern (not Puppeteer API)
await new Promise(resolve => setTimeout(resolve, 2000));
// Why wrong: No visibility into when action actually completes

// WRONG: Multiple redundant waits
await page.goto(url, { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 2000));  // Added delay
await page.waitForSelector('#content');  // Another wait
// Why wrong: Chain waits, don't stack them
```

---

## Polling Optimization

### Current Pattern (2025)

The `polling` option in `waitForFunction` controls polling frequency:

```typescript
// BEST: Use 'raf' (requestAnimationFrame) for UI/style changes
// - Polls on every browser refresh cycle (~16ms, 60fps)
// - Tightest polling, zero CPU waste
// - Default behavior
await page.waitForFunction(
  () => window.getComputedStyle(el).opacity === '1',
  { polling: 'raf', timeout: 5000 }
);

// GOOD: Use 'mutation' for DOM changes (elements added/removed)
// - Polls only when DOM actually changes
// - Very efficient, only fires on mutations
// - Best for waiting on new elements
await page.waitForFunction(
  () => document.querySelectorAll('.item').length > oldCount,
  { polling: 'mutation', timeout: 5000 }
);

// ACCEPTABLE: Use numeric interval (milliseconds) for API responses
// - 100ms minimum safe interval (no CPU spin)
// - Use when neither 'raf' nor 'mutation' apply
await page.waitForFunction(
  async () => {
    const response = await fetch('/api/status');
    const data = await response.json();
    return data.ready === true;
  },
  { polling: 100, timeout: 10000 }  // Poll every 100ms
);

// EFFICIENT: Combine with modern async patterns
await Promise.all([
  page.waitForFunction(
    () => document.readyState === 'complete',
    { polling: 'raf', timeout: 10000 }
  ),
  page.waitForNetworkIdle({ idleTime: 500, timeout: 10000 })
]);
```

### Key API Details

| Method | Polling | Use When | Notes |
|--------|---------|----------|-------|
| `waitForSelector(selector, options)` | N/A | Element must appear in DOM | Returns `HTMLElement` or timeout; fastest for DOM presence |
| `waitForFunction(fn, options)` | `'raf'` (default) | Complex condition | Default polling is optimal for most cases |
| | `'mutation'` | DOM changes | Best for watching elements added/removed |
| | `number` | Async checks | Use ≥100ms to avoid CPU spin |
| `waitForNetworkIdle(options)` | N/A | Network complete | `idleTime: 500` (default), ideal for SPAs |
| `page.goto(url, options)` | N/A | Navigation | `waitUntil: 'networkidle0'` fastest if safe |

---

## Open Questions Answered

### What's the minimum safe slowMo value?

**Answer:** `slowMo: 0` is the only safe production value.

- `slowMo` exists **only for debugging**, not for test stability
- Setting it to avoid "race conditions" is wrong — that indicates unreliable waits
- Real race conditions are fixed with proper `waitFor*` methods, not `slowMo`
- Minimum safe: **0ms** (default, recommended for production)
- For debugging: **250ms** is visible but still responsive

**Source:** Puppeteer official docs state slowMo is for "seeing what's going on" (debugging aid), not reliability.

### Can polling intervals go below 100ms without CPU spin?

**Answer:** No safe values below 100ms for numeric polling.

- **100ms** is the practical minimum for numeric `polling` parameter
- Below 100ms causes excessive CPU usage with diminishing benefit
- Use `'raf'` or `'mutation'` instead of numeric values for high-frequency needs:
  - `'raf'`: Polls at browser refresh rate (~60fps = ~16ms) with zero CPU waste
  - `'mutation'`: Event-driven, zero polling overhead

**Why:** Numeric polling below 100ms creates busy-loop conditions. Named polling modes (`'raf'`, `'mutation'`) are event-driven and inherently efficient.

### Are there waits that can be removed entirely?

**Answer:** Yes — remove any fixed delays and redundant stacking.

**Remove entirely:**
```typescript
// ❌ REMOVE: Fixed delays (all variants)
await new Promise(r => setTimeout(r, 1000));
await page.waitForTimeout(1000);  // (deprecated anyway, v22+)
```

**Remove redundant stacking:**
```typescript
// ❌ WRONG: Stacking waits
await page.goto(url, { waitUntil: 'networkidle0' });
await page.waitForNetworkIdle({ idleTime: 500 });  // Redundant
await page.waitForSelector('#content');  // OK if needed

// ✅ RIGHT: Use ONE appropriate wait
await page.goto(url, { waitUntil: 'networkidle0' });
await page.waitForSelector('#content');  // Only if element might not exist
```

**Smart reductions:**
```typescript
// ❌ SLOW: Wait for network, then wait for element
await page.goto(url);
await page.waitForNetworkIdle();
await page.waitForSelector('.result');
// ~1-3 seconds total

// ✅ FAST: Combined waits
await Promise.all([
  page.goto(url, { waitUntil: 'networkidle0' }),
  page.waitForSelector('.result')
]);
// Returns as soon as BOTH conditions met (faster)
```

---

## Quick Reference

| Task | Current Pattern | Deprecated Pattern |
|------|-----------------|-------------------|
| Wait for element | `page.waitForSelector(sel, {timeout})` | `sleep + querySelector` |
| Wait for condition | `page.waitForFunction(fn, {polling:'raf'})` | Manual polling loop |
| Wait for network | `page.waitForNetworkIdle({idleTime:500})` | Fixed delay after goto |
| Navigation complete | `page.goto(url, {waitUntil:'networkidle0'})` | Fixed 2s delay after goto |
| Debugging (observe) | Launch with `slowMo:250, headless:false` | `slowMo:50` in production |
| Wait for DOM change | `waitForFunction(fn, {polling:'mutation'})` | Polling with 500ms interval |
| Wait for style change | `waitForFunction(fn, {polling:'raf'})` | Polling with interval |

---

## Implementation Checklist for Claude Code

When Claude Code generates wait logic, it should use **ONLY** these patterns:

- [ ] **Never** set `slowMo > 0` for production tests (use 0)
- [ ] **Never** use fixed delays (`sleep`, `waitForTimeout`, `new Promise(...)`)
- [ ] **Always** use event-based waiting (`waitForSelector`, `waitForFunction`, `waitForNetworkIdle`)
- [ ] **Default** to `polling: 'raf'` (already the default) for `waitForFunction`
- [ ] **Use** `polling: 'mutation'` when watching DOM additions/removals
- [ ] **Never** use numeric polling below 100ms
- [ ] **Avoid** stacking multiple waits — combine with `Promise.all()` when independent
- [ ] **Prefer** `page.goto(url, {waitUntil:'networkidle0'})` over `goto + sleep`
- [ ] **Remove** any `waitForTimeout()` calls (deprecated in v22+)

---

## Code Example: Before & After

### Before (Slow)
```typescript
async function loadSearchResults(page, query) {
  await page.goto('/search');
  await new Promise(r => setTimeout(r, 2000));  // Fixed delay
  await page.type('input[name="q"]', query);
  await new Promise(r => setTimeout(r, 500));
  await page.click('button[type="submit"]');
  await page.waitForNetworkIdle();
  await new Promise(r => setTimeout(r, 1000));  // "Ensure it loaded"
  return page.$$('.result');
}
// Time: ~3.5 seconds minimum
```

### After (Fast)
```typescript
async function loadSearchResults(page, query) {
  await page.goto('/search', { waitUntil: 'domcontentloaded' });
  await page.type('input[name="q"]', query);

  // Combine navigation + element wait
  const [, handle] = await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForFunction(
      () => document.querySelectorAll('.result').length > 0,
      { polling: 'mutation', timeout: 10000 }
    )
  ]);

  return page.$$('.result');
}
// Time: 400-800ms (typically)
```

**Key improvements:**
1. Removed all fixed delays (3.5s saved)
2. Combined parallel waits (reduced waterfall)
3. Used event-based detection for results

---

## Benchmarks (Typical)

From research and Puppeteer official docs:

| Scenario | Bad Pattern | Good Pattern | Speedup |
|----------|------------|--------------|---------|
| Simple navigation | `goto + sleep 2s` | `goto {waitUntil:'domcontentloaded'}` | 2-3× |
| Wait for element | `sleep 1s + $` | `waitForSelector` | 5-10× |
| Form submission | `click + sleep 2s` | `click + waitForNetworkIdle` | 3-5× |
| Multiple actions | Sequential sleeps | `Promise.all` waits | 2-4× |

---

## References

- [Puppeteer Official API: waitForFunction](https://pptr.dev/api/puppeteer.page.waitforfunction)
- [Puppeteer Official API: FrameWaitForFunctionOptions](https://pptr.dev/api/puppeteer.framewaitforfunctionoptions)
- [Puppeteer Official API: waitForNetworkIdle](https://pptr.dev/api/puppeteer.page.waitfornetworkidle)
- [Puppeteer Debugging Guide](https://pptr.dev/guides/debugging)
- Puppeteer v24+ (current, 2024-2025)
