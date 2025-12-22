# Risks: E2E Demo Speed Optimization

**Purpose:** Catalog what Claude Code might generate incorrectly when optimizing Puppeteer e2e test timing
**Researched:** 2025-12-22

---

## Deprecated Patterns to Avoid

### Pattern 1: `page.waitFor()` - REMOVED

**What Claude might generate (incorrect):**
```typescript
// WRONG - waitFor() was removed in Puppeteer v10+
await page.waitFor(1000)                 // Time-based wait
await page.waitFor('.selector')          // Selector-based wait
await page.waitFor(() => someCondition)  // Function-based wait
```

**Why it fails:**
- Removed entirely in v10+; causes "waitFor is not a function" error
- GitHub issue: puppeteer/puppeteer#6214

**What to use instead:**
```typescript
// For time delays
await page.waitForTimeout(1000)

// For selectors
await page.waitForSelector('.selector', { timeout: 5000 })

// For custom conditions
await page.waitForFunction(() => someCondition, { timeout: 5000 })
```

---

### Pattern 2: `page.waitForTimeout()` is deprecated

**What Claude might generate (still works but discouraged):**
```typescript
// Works but discouraged - this is a hard/fixed wait
await page.waitForTimeout(3000)
```

**Why it's problematic:**
- Puppeteer team discourages hard waits as anti-pattern
- Slows tests unnecessarily if event happens earlier
- When optimizing for speed, this is the exact thing to eliminate
- Stack Overflow warnings: "do not use waitForTimeout as primary strategy"

**What to use instead:**
```typescript
// Event-based waits (better for speed optimization)
await page.waitForSelector('.loaded-indicator')
await page.waitForNavigation({ waitUntil: 'networkidle0' })
await page.waitForFunction(() => window.appReady === true)
```

---

## Common Mistakes When Reducing Delays

### Mistake 1: Removing All Fixed Delays Blindly

**What Claude might generate:**
```typescript
// WRONG - removes ALL delays without understanding why they existed
// Before:
await page.click('#submit')
await page.waitForTimeout(2000)  // Some event happens here

// After (Claude's "optimization"):
await page.click('#submit')
// Immediate next action - WILL FAIL
```

**What happens:**
- Test becomes flaky and intermittently fails
- Works fine on fast machines, fails on slow/CI environments
- Unpredictable: sometimes passes, sometimes fails

**Why it's wrong:**
- Some delays exist because events genuinely take processing time
- Modal animations complete in ~300ms
- API calls need time to round-trip
- DOM needs time to update after state changes

**Correct approach:**
```typescript
// Wait for SPECIFIC condition, not arbitrary time
await page.click('#submit')

// Instead of page.waitForTimeout(2000), wait for:
// 1. Modal/spinner to appear first
await page.waitForSelector('.loading-spinner', { timeout: 1000 })
// 2. Then wait for it to disappear
await page.waitForSelector('.loading-spinner', { timeout: 30000, hidden: true })

// OR wait for specific element that signals completion
await page.waitForSelector('.success-message', { timeout: 30000 })
```

---

### Mistake 2: Confusing `networkidle0` vs `networkidle2`

**What Claude might generate:**
```typescript
// Might use wrong one based on incomplete understanding
await page.goto(url, { waitUntil: 'networkidle0' })

// Then immediately interact, not realizing difference
```

**Why it matters for speed optimization:**

| Mode | Waits For | Use Case | Speed |
|------|-----------|----------|-------|
| `networkidle0` | Zero active network connections | APIs/data fully loaded | Slower, safer |
| `networkidle2` | Max 2 connections for 500ms | Initial load complete | Faster, risky |
| `load` | DOMContentLoaded | HTML parsed | Fastest, often incomplete |

**Critical issue:**
- `networkidle0` can hang on sites with keep-alive connections
- `networkidle2` can proceed before all data loads (e.g., charts rendering)
- Using wrong one causes either hangs or flakiness

**Correct approach:**
```typescript
// For SPA dashboards with many API calls:
await page.goto(url, { waitUntil: 'load' })
// Then wait for SPECIFIC element to appear:
await page.waitForSelector('[data-ready="true"]')

// NOT blindly using networkidle0 which will timeout waiting for analytics/ads
```

---

### Mistake 3: Polling Too Aggressively

**What Claude might generate:**
```typescript
// WRONG - polling every 1ms causes CPU thrashing
await page.waitForFunction(
  () => document.querySelector('.loaded') !== null,
  { polling: 1 }  // 1ms is too aggressive
)

// Or with default polling (100ms) but in tight loop
for (let i = 0; i < 100; i++) {
  if (await page.evaluate(() => isReady())) break
  // Polling loop executing 100 times
}
```

**What happens:**
- CPU usage spikes to 100%
- Blocks event loop
- Can cause timeouts on slower systems
- Test appears faster but system becomes unresponsive

**Why it's wrong:**
- Polling < 10ms is aggressive and wasteful
- Default 100ms is reasonable for most cases
- `mutation` mode is better for DOM changes

**Correct approach:**
```typescript
// Option 1: Use mutation polling (more efficient)
await page.waitForFunction(
  () => document.querySelector('.loaded') !== null,
  { polling: 'mutation' }  // Triggers on DOM changes, not interval
)

// Option 2: Reasonable interval
await page.waitForFunction(
  () => isReady(),
  { polling: 100, timeout: 30000 }  // 100ms is standard
)

// Option 3: Use waitForSelector which is optimized
await page.waitForSelector('.loaded', { timeout: 30000 })
```

---

### Mistake 4: Not Waiting for Hydration

**What Claude might generate:**
```typescript
// WRONG - page.goto() completes but React hasn't hydrated yet
await page.goto(url, { waitUntil: 'networkidle0' })

// Immediately try to click - element exists but isn't interactive
await page.click('#interactive-button')  // May fail silently or throw
```

**What happens:**
- HTML is on the page (selectors match)
- But React/Vue hasn't attached event handlers yet
- Click does nothing or fails unpredictably
- Test passes on dev machine (instant hydration) but fails in CI

**Why it's wrong:**
- Network idle doesn't mean JavaScript has executed
- Hydration can take 100-2000ms depending on bundle size
- No automatic wait for hydration

**Correct approach:**
```typescript
// Wait for page to render AND be interactive
await page.goto(url, { waitUntil: 'load' })

// Then wait for hydration signal
// Option 1: Wait for JS library to signal ready
await page.waitForFunction(() => window.__APP_READY === true, { timeout: 10000 })

// Option 2: Wait for specific interactive element
await page.waitForFunction(
  () => {
    const btn = document.querySelector('#interactive-button')
    return btn && btn.onclick !== null  // Has handler attached
  },
  { timeout: 10000 }
)

// Option 3: Use custom hydration check
await page.waitForFunction(() => {
  return document.readyState === 'complete' &&
         window.requestIdleCallback !== undefined  // Browser APIs ready
}, { timeout: 10000 })
```

---

### Mistake 5: Ignoring slowMo on Different Machines

**What Claude might generate:**
```typescript
// Development (fast machine)
const browser = await puppeteer.launch({ slowMo: 0 })

// Test passes locally but fails in CI with older hardware
// No warning, just intermittent failures
```

**What happens:**
- Works fine on dev machine (fast CPU/disk)
- Fails in CI environments (shared runners, slower)
- Works on first run, fails on subsequent runs (caching effects)

**Why it's wrong:**
- `slowMo: 0` removes ALL artificial delays
- Some sites have genuine rendering/interaction delays
- CI environments are often slower than local machines

**Safe approach when optimizing:**
```typescript
// Don't go to zero - use minimum safe values
const browser = await puppeteer.launch({
  slowMo: 5  // Still allows optimization but adds safety margin
})

// Better: Make slowMo configurable
const slowMo = process.env.PUPPETEER_SLOWMO || 10
const browser = await puppeteer.launch({ slowMo })

// Then test with:
// Local: PUPPETEER_SLOWMO=0 npm test
// Safe: PUPPETEER_SLOWMO=50 npm test
// CI: PUPPETEER_SLOWMO=100 npm test
```

---

## Race Conditions to Watch

### Race Condition 1: Click Before Element is Clickable

**What Claude might generate:**
```typescript
// WRONG - element exists but isn't interactive
await page.waitForSelector('.button')  // Element is in DOM
await page.click('.button')             // But might be disabled/hidden/not interactive
```

**When it happens:**
- After removing pre-click delays
- After setting `slowMo: 0`
- On slow machines or under load

**Why it fails:**
```typescript
// Timeline:
// T=0ms: DOM renders <button disabled>
// T=50ms: waitForSelector returns (element exists)
// T=50ms: click() executes on disabled button
// T=100ms: JS removes disabled attribute
// Result: Click was ineffective
```

**Fix:**
```typescript
// Wait for visibility AND enabled state
await page.waitForSelector('.button:not([disabled])', { timeout: 30000 })
await page.click('.button')

// OR use more explicit check
await page.waitForFunction(
  selector => {
    const el = document.querySelector(selector)
    if (!el) return false
    const style = window.getComputedStyle(el)
    return style.visibility !== 'hidden' &&
           style.display !== 'none' &&
           !el.disabled
  },
  {},
  '.button'
)
await page.click('.button')
```

---

### Race Condition 2: Navigation Before Page Ready

**What Claude might generate:**
```typescript
// WRONG - race between click and navigation setup
await page.click('a[href="/next-page"]')  // Triggers navigation
await page.waitForNavigation()              // Might miss it
```

**Why it fails:**
- Navigation can start before `waitForNavigation()` is listening
- Creates a race condition
- GitHub issue: puppeteer/puppeteer#1412

**Fix:**
```typescript
// Set up wait BEFORE triggering action
const navigationPromise = page.waitForNavigation({
  waitUntil: 'networkidle0',
  timeout: 30000
})
await page.click('a[href="/next-page"]')
await navigationPromise  // Now we're guaranteed to catch it

// OR in Promise.all (even clearer)
await Promise.all([
  page.waitForNavigation({ waitUntil: 'load' }),
  page.click('a[href="/next-page"]')
])
```

---

### Race Condition 3: waitForNetworkIdle Timeout Issues

**What Claude might generate:**
```typescript
// Can timeout even when network is genuinely idle
await page.waitForNetworkIdle({ timeout: 5000 })
```

**Why it fails:**
- GitHub issue: puppeteer/puppeteer#8383
- Has internal timer management bugs
- Can fail inconsistently (sometimes works, sometimes hangs)
- Particularly breaks when called multiple times in same test

**Fix:**
```typescript
// Option 1: Use timeout but be generous
await page.waitForNetworkIdle({ timeout: 30000 })

// Option 2: Don't call multiple times - use setDefaultNavigationTimeout
page.setDefaultNavigationTimeout(30000)
await page.goto(url, { waitUntil: 'networkidle0' })

// Option 3: Use watchdog timer
const idlePromise = page.waitForNetworkIdle({ timeout: 10000 })
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('Network idle watchdog')), 12000)
)
try {
  await Promise.race([idlePromise, timeoutPromise])
} catch (e) {
  // Fall back to alternative wait strategy
  await page.waitForSelector('[data-loaded="true"]', { timeout: 30000 })
}
```

---

### Race Condition 4: Element Removed After waitForSelector

**What Claude might generate:**
```typescript
// WRONG - element might be removed between wait and use
const element = await page.waitForSelector('.modal')
// ... some code runs ...
await element.click()  // Element might have been removed from DOM
```

**When it happens:**
- Modal closes and is removed
- Error message disappears
- Loading spinner vanishes
- Timing changed to faster (more chance of this gap)

**Fix:**
```typescript
// Don't save element handle - re-query before use
await page.waitForSelector('.modal', { visible: true })
await page.click('.modal')  // Gets fresh reference

// OR use page.evaluate for atomic operation
await page.evaluate(() => {
  const el = document.querySelector('.modal')
  if (el && !el.disabled) {
    el.click()
  }
})
```

---

## Puppeteer-Specific Gotchas

### Gotcha 1: `waitForNavigation()` Can Hang Forever

**Issue:** If no navigation occurs, `waitForNavigation()` hangs indefinitely

```typescript
// WRONG - if click doesn't trigger navigation, hangs forever
await page.waitForNavigation()
await page.click('.not-a-link')  // Doesn't navigate
```

**Fix:**
```typescript
// Always set explicit timeout
await page.waitForNavigation({ timeout: 30000 })
await page.click('a[href]')

// OR use Promise.race to implement timeout
const navigationPromise = page.waitForNavigation()
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('Nav timeout')), 30000)
)
await Promise.race([navigationPromise, timeoutPromise])
```

---

### Gotcha 2: `networkidle2` Can Hang on Keep-Alive Connections

**Issue:** Some servers maintain persistent connections, causing `networkidle0` to timeout

```typescript
// Might timeout waiting for zero connections
await page.goto(url, { waitUntil: 'networkidle0', timeout: 5000 })
```

**Fix:**
```typescript
// Use reasonable timeout
page.setDefaultNavigationTimeout(30000)

// Avoid networkidle0, prefer networkidle2 or load
await page.goto(url, { waitUntil: 'load', timeout: 30000 })

// Then wait for specific signal
await page.waitForSelector('.content-ready')
```

---

### Gotcha 3: Animations Run Faster in Headless Mode

**Issue:** CSS animations execute faster in headless Chrome than in headed mode

```typescript
// This timing works in headed but fails in headless (CI)
await page.waitForTimeout(500)  // Assumes animation takes 500ms
await page.click('.animated-button')  // Button might still be animating in headed mode
```

**Why:**
- Headless rendering is faster (no display overhead)
- Animation timing is tied to frame rendering, not wallclock time
- Same CSS runs at different speeds depending on mode

**Fix:**
```typescript
// Don't use fixed delays for animations
// Instead wait for animation to complete

// Option 1: Wait for animation class to be removed
await page.waitForFunction(
  selector => {
    return !document.querySelector(selector).classList.contains('animating')
  },
  {},
  '.button'
)

// Option 2: Wait for transform/opacity changes to stabilize
await page.waitForFunction(() => {
  // Wait until computed styles stop changing for 100ms
  // (indicates animation completed)
  return window.__animationComplete === true
})

// Option 3: Just increase slowMo slightly instead of relying on timing
const browser = await puppeteer.launch({ slowMo: 10 })
```

---

### Gotcha 4: `page.mouse.move()` Has Weird Timing Behavior

**Issue:** Mouse movement can be slow or affected by devtools open/closed state

```typescript
// GitHub issue: puppeteer/puppeteer#10524
// Moving mouse might be slower than expected, affecting downstream timing
```

**Impact on optimization:**
- Can't rely on fixed delay after mouse move
- Hover effects might not trigger at expected time
- Tests flaky depending on CPU load

**Fix:**
```typescript
// Don't use fixed delay after mouse.move()
// Instead wait for hover effects to complete

await page.mouse.move(x, y)

// Wait for hover state to apply
await page.waitForFunction(
  selector => {
    const el = document.querySelector(selector)
    return window.getComputedStyle(el).backgroundColor === 'rgb(0, 0, 255)'  // Hover color
  },
  {},
  '.hover-element'
)

// OR use :hover state check
await page.waitForFunction(
  selector => {
    // Check if :hover styles have been applied
    const testEl = document.querySelector(selector)
    return testEl?.matches(':hover')  // Might not work; browser dependent
  }
)
```

---

### Gotcha 5: `slowMo` Applies to ALL Operations, Not Just Waits

**Important when optimizing:**

```typescript
// If you have many operations, slowMo: 50 multiplies
const browser = await puppeteer.launch({ slowMo: 50 })

// Each operation adds 50ms:
// - page.goto() = +50ms
// - page.click() = +50ms
// - page.type() = +50ms
// - page.evaluate() = +50ms
//
// Total for 10 operations = 500ms just from slowMo
```

**Impact:**
- Removing slowMo entirely (0) can shave off 500ms+ from test suite
- But increases flakiness
- Sweet spot: 5-10ms

**Correct approach:**
```typescript
// Tune slowMo per environment
const slowMo = {
  development: 0,     // Debug locally without delays
  test: 10,          // Safe for most machines
  ci: 50            // Extra margin for shared CI runners
}[process.env.ENV || 'test']

const browser = await puppeteer.launch({ slowMo })
```

---

## Critical Warnings

### Warning 1: Test Multiple Times Before Claiming Success

**Flakiness often doesn't appear on first run:**

```typescript
// Test passes once, but is actually racy
npm test  # PASS
npm test  # PASS
npm test  # FAIL (flaky!)
```

**Why:**
- Disk caching (first run slower than subsequent)
- Memory state (cold start vs warm)
- System load variations
- Background process interference

**Rule:** Run optimized tests 5-10 times before committing.

---

### Warning 2: Don't Remove Delays Before API Calls

**Critical for auth/token handling:**

```typescript
// WRONG - removes delay before API call completes
await page.click('.login-button')  // Sends credentials to server
// Immediately navigate - auth token might not be set yet
await page.goto('/dashboard')
```

**Why it matters:**
- Server sends Set-Cookie headers
- Browser processes headers asynchronously
- If navigation happens before cookie is set, you get 401
- Looks like random test failure

**Safe approach:**
```typescript
// Wait for auth response to complete
const responsePromise = page.once('response',
  response => response.url().includes('/login') && response.ok()
)

await page.click('.login-button')
await responsePromise  // Wait for auth response

// Now safe to navigate
await page.goto('/dashboard')

// OR wait for auth signal in page
await page.waitForFunction(() => window.localStorage.getItem('auth_token'))
```

---

### Warning 3: Be Careful with `page.setDefaultTimeout(0)`

**Can cause cryptic failures:**

```typescript
// WRONG - no timeout means tests hang forever on failures
page.setDefaultTimeout(0)

await page.waitForSelector('.never-appears')  // Hangs forever
```

**Fix:**
```typescript
// Always have reasonable default timeout
page.setDefaultTimeout(30000)  // 30 seconds for selector waits

// Can override per action if needed
await page.waitForSelector('.might-not-appear', { timeout: 5000 })
```

---

### Warning 4: Network Conditions Can Affect Optimized Tests

**optimized tests fail under network throttling:**

```typescript
// Works on localhost but fails with network throttling
const optimized_test = async () => {
  await page.goto(url, { waitUntil: 'load' })
  await page.click('.button')  // Might not have loaded yet on slow 3G
}

// Enable network throttling to test resilience
await page.emulateCDPProperties({
  networkConditions: {
    downloadThroughput: 1000 * 100 / 8,  // 100kb/s
    uploadThroughput: 1000 * 20 / 8,
    latency: 400
  }
})

await optimized_test()  // Now reveals flakiness!
```

---

## Summary: Safe Optimization Rules

1. **Replace, don't remove:** `page.waitForTimeout(1000)` → `page.waitForSelector('.loaded')`
2. **Test 5+ times:** Verify no flakiness on first run
3. **Use slowMo: 5-10:** Never go to 0 without thorough testing
4. **Prefer event-based:** Always wait for specific conditions, not time
5. **Watch for hydration:** React/Vue need time to become interactive
6. **Atomic operations:** Use `Promise.all()` for click+navigate pairs
7. **Test in CI environment:** Local success != CI success
8. **Monitor against:** Network throttling, slow hardware, high load
