---
created: 2026-01-03
branch: main
---

# Handoff: Cost Estimation Feature (IMP-001) Complete

## Summary
Implemented pre-execution cost estimation for `eval run` command. Users can now see estimated API costs before running evaluations, with options to abort if cost exceeds a threshold or skip confirmation.

## Current State
**Working:**
- `eval run <suite> --dry-run` - shows cost estimate without executing
- `eval run <suite> --max-cost 0.50` - aborts if estimate > $0.50
- `eval run <suite> -y` - skips confirmation prompt
- Token estimation using character-based approximation (~4 chars/token)
- Includes LLM grading costs in estimate
- All tests passing, typecheck clean

**Commits pushed to main:**
- `f245651` feat(eval): add pre-execution cost estimation
- `e7b9f8e` docs: add feature brainstorm with 10 ranked improvements

## Files Changed
| File | Changes |
|------|---------|
| `src/api/anthropic.ts` | Added `estimateTokens()`, `estimateCost()`, exported `MODEL_COSTS` |
| `src/types.ts` | Added `CostEstimate` interface |
| `src/eval-runner.ts` | Added `estimateEvalCost()` function |
| `src/commands/eval.ts` | Added `--dry-run`, `--max-cost`, `-y` flags + confirmation flow |
| `src/api/anthropic.test.ts` | Unit tests for token estimation |
| `docs/ideas/2026-01-02-features-brainstorm-claude.md` | 10 ranked feature ideas |

## Next Steps (from brainstorm)
1. **IMP-002**: Golden dataset management - mark high-quality test cases
2. **IMP-003**: Onboarding wizard - `eval-cli init` command
3. **IMP-004**: Streaming LLM grading output
4. **IMP-005**: Webhook notifications on eval completion

## Context
- Token estimation accuracy is ±20% (documented in CLI output)
- Uses ~4 chars/token ratio (no tokenizer dependency added)
- Grading cost estimate assumes ~200 input + 100 output tokens per grading call
- Confirmation prompt uses Node's readline (sync blocking)
- The e2e-demo speed optimization (PR #4) was also merged this session
