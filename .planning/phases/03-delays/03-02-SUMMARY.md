---
phase: 03-delays
plan: 02
type: summary
---

# Summary: Post-Run and CSV Export Delay Optimization

## Objective
Replace the 2000ms post-run delay with condition-based wait and reduce CSV export delay from 3000ms to 500ms.

## Results

| Task | Status | Notes |
|------|--------|-------|
| Replace 2000ms post-run delay | ✅ Complete | Replaced with `page.waitForFunction` checking for cell content |
| Reduce 3000ms CSV delay to 500ms | ✅ Complete | Downloads trigger immediately |
| TypeScript typecheck | ✅ Pass | Fixed iteration syntax for strict mode |
| e2e-demo verification | ✅ Pass | CSV export successful |

## Changes Made

**src/browser/workbench.ts** (lines 402-423) - Post-run delay

Replaced:
```typescript
// Additional wait for the output to appear
await page.evaluate(() => new Promise((r) => setTimeout(r, 2000)));
```

With:
```typescript
// Wait for output cells to have content (not just row existence)
await page.waitForFunction(
  () => {
    const rows = document.querySelectorAll('tr[data-testid="test-case-row"], table tbody tr');
    if (rows.length === 0) return false;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row) continue;
      const cells = row.querySelectorAll('td');
      for (let j = 0; j < cells.length; j++) {
        const cell = cells[j];
        if (!cell) continue;
        if ((cell.textContent?.length ?? 0) > 20) return true;
      }
    }
    return false;
  },
  { polling: 100, timeout: 10000 }
).catch(() => {
  // Timeout acceptable - output might be minimal or evaluation fast
});
```

**src/browser/workbench.ts** (lines 516-518) - CSV export delay

Replaced:
```typescript
// Give time for download to trigger
await new Promise((r) => setTimeout(r, 3000));
```

With:
```typescript
// Brief wait for download to trigger - downloads happen asynchronously
// Note: No reliable way to detect download completion in Puppeteer without CDP
await new Promise((r) => setTimeout(r, 500));
```

## Performance

| Metric | Value |
|--------|-------|
| Runtime | 476.9s |
| Previous (03-01) | 484.7s |
| Delta | -7.8s (improvement) |
| CSV export | ✅ Working |

Net savings from this plan: ~4.5s (2000ms + 3000ms - condition wait time - 500ms replacement)

## Verification

- [x] No `setTimeout(r, 2000)` in runEvaluation method
- [x] No `setTimeout(r, 3000)` in exportResults method
- [x] CSV export delay now 500ms
- [x] `pnpm typecheck` passes
- [x] e2e-demo completes all 9 steps
- [x] CSV saved: `debug/e2e-demo/results.csv`

## Duration

- Started: After 03-01 completion
- Completed: 2025-12-22
- Execution time: ~8 min
