import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compareVersions } from "./eval-runner.js";
import type { EvalResult } from "./types.js";

function makeResult(
  version: number,
  cases: Array<{ id: string; passed: boolean; score?: number; output?: string }>
): EvalResult {
  return {
    id: `r${version}`,
    evalSuiteId: "suite1",
    promptId: "prompt1",
    promptVersion: version,
    timestamp: "2025-01-01T00:00:00.000Z",
    model: "claude-3-5-haiku-20241022",
    results: cases.map((c) => ({
      testCaseId: c.id,
      input: {},
      output: c.output ?? "out",
      passed: c.passed,
      score: c.score,
      latencyMs: 10,
      inputTokens: 1,
      outputTokens: 1,
      costUsd: 0,
    })),
    summary: {
      total: cases.length,
      passed: cases.filter((c) => c.passed).length,
      failed: cases.filter((c) => !c.passed).length,
      errored: 0,
      totalLatencyMs: 10 * cases.length,
      totalInputTokens: cases.length,
      totalOutputTokens: cases.length,
      totalCostUsd: 0,
    },
  };
}

describe("compareVersions", () => {
  it("groups results by test case across selected versions", () => {
    const results = [
      makeResult(1, [
        { id: "a", passed: true, score: 1, output: "v1a" },
        { id: "b", passed: false, score: 0, output: "v1b" },
      ]),
      makeResult(2, [
        { id: "a", passed: true, score: 1, output: "v2a" },
        { id: "b", passed: true, score: 0.8, output: "v2b" },
      ]),
      makeResult(3, [
        { id: "a", passed: false, score: 0.2, output: "v3a" },
      ]),
    ];

    const comparisons = compareVersions(results, [1, 2]);
    assert.equal(comparisons.length, 2);

    const byId = Object.fromEntries(comparisons.map((c) => [c.testCaseId, c]));
    assert.equal(byId["a"]?.results.length, 2);
    assert.equal(byId["b"]?.results.length, 2);
    assert.deepEqual(
      byId["a"]?.results.map((r) => r.version),
      [1, 2]
    );
    assert.equal(byId["b"]?.results.find((r) => r.version === 2)?.passed, true);
    // version 3 excluded
    assert.ok(!byId["a"]?.results.some((r) => r.version === 3));
  });

  it("returns empty when no results match versions", () => {
    const results = [makeResult(5, [{ id: "x", passed: true }])];
    assert.deepEqual(compareVersions(results, [1, 2]), []);
  });
});
