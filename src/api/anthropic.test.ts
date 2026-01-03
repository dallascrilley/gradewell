import { describe, it } from "node:test";
import assert from "node:assert";
import { estimateTokens, estimateCost, calculateCost, MODEL_COSTS } from "./anthropic.js";

describe("estimateTokens", () => {
  it("returns 0 for empty string", () => {
    assert.strictEqual(estimateTokens(""), 0);
  });

  it("estimates ~4 characters per token", () => {
    // 100 characters should be ~25 tokens
    const text = "a".repeat(100);
    assert.strictEqual(estimateTokens(text), 25);
  });

  it("rounds up for partial tokens", () => {
    // 5 characters should round up to 2 tokens (5/4 = 1.25 → 2)
    assert.strictEqual(estimateTokens("hello"), 2);
  });

  it("handles typical English text", () => {
    const text = "The quick brown fox jumps over the lazy dog.";
    // 44 chars / 4 = 11 tokens
    assert.strictEqual(estimateTokens(text), 11);
  });
});

describe("estimateCost", () => {
  it("estimates cost for claude-sonnet-4", () => {
    const result = estimateCost("claude-sonnet-4-20250514", "Hello world", 100);
    // 11 chars / 4 = 3 input tokens
    // 3 * $3/M + 100 * $15/M = $0.000009 + $0.0015 = $0.001509
    assert.strictEqual(result.inputTokens, 3);
    assert.strictEqual(result.outputTokens, 100);
    assert.ok(result.costUsd > 0);
    assert.ok(result.costUsd < 0.01);
  });

  it("uses default output tokens when not specified", () => {
    const result = estimateCost("claude-sonnet-4-20250514", "Hello");
    assert.strictEqual(result.outputTokens, 500);
  });

  it("falls back to sonnet pricing for unknown models", () => {
    const knownResult = estimateCost("claude-sonnet-4-20250514", "test", 100);
    const unknownResult = estimateCost("unknown-model", "test", 100);
    assert.strictEqual(knownResult.costUsd, unknownResult.costUsd);
  });
});

describe("calculateCost", () => {
  it("calculates actual cost from token counts", () => {
    // 1000 input + 1000 output for claude-sonnet-4
    // 1000 * $3/M + 1000 * $15/M = $0.003 + $0.015 = $0.018
    const cost = calculateCost("claude-sonnet-4-20250514", 1000, 1000);
    assert.strictEqual(cost, 0.018);
  });

  it("uses correct pricing for haiku", () => {
    // 1000 input + 1000 output for claude-3-5-haiku
    // 1000 * $1/M + 1000 * $5/M = $0.001 + $0.005 = $0.006
    const cost = calculateCost("claude-3-5-haiku-20241022", 1000, 1000);
    assert.strictEqual(cost, 0.006);
  });
});

describe("MODEL_COSTS", () => {
  it("exports model costs for estimation", () => {
    assert.ok(MODEL_COSTS["claude-sonnet-4-20250514"]);
    assert.ok(MODEL_COSTS["claude-3-5-sonnet-20241022"]);
    assert.ok(MODEL_COSTS["claude-3-5-haiku-20241022"]);
  });

  it("has correct structure", () => {
    const sonnetCosts = MODEL_COSTS["claude-sonnet-4-20250514"];
    assert.strictEqual(typeof sonnetCosts?.input, "number");
    assert.strictEqual(typeof sonnetCosts?.output, "number");
  });
});
