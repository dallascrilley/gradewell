import assert from "node:assert/strict";
import { test } from "node:test";

type WaitForCondition = <T>(
  condition: () => T | Promise<T> | false | null | undefined,
  options?: { timeoutMs?: number; intervalMs?: number; description?: string }
) => Promise<T>;

test("waitForCondition resolves once the condition returns a value", async () => {
  // Pseudocode:
  // - load utils module
  // - assert waitForCondition exists
  // - return false twice, then return a value
  // - expect the resolved value and that the condition ran multiple times
  const utils = await import("./utils.js");
  const waitForCondition = utils.waitForCondition as WaitForCondition | undefined;

  assert.equal(
    typeof waitForCondition,
    "function",
    "waitForCondition not implemented"
  );

  const waitForConditionFn = waitForCondition as WaitForCondition;

  let attempts = 0;
  const result = await waitForConditionFn(() => {
    attempts += 1;
    if (attempts < 3) return false;
    return "ready";
  }, { timeoutMs: 100, intervalMs: 1, description: "ready" });

  assert.equal(result, "ready");
  assert.ok(attempts >= 3);
});

test("waitForCondition throws after timing out", async () => {
  // Pseudocode:
  // - load utils module
  // - assert waitForCondition exists
  // - keep returning false until timeout
  // - expect a timeout error with the description
  const utils = await import("./utils.js");
  const waitForCondition = utils.waitForCondition as WaitForCondition | undefined;

  assert.equal(
    typeof waitForCondition,
    "function",
    "waitForCondition not implemented"
  );

  const waitForConditionFn = waitForCondition as WaitForCondition;

  await assert.rejects(
    () => waitForConditionFn(() => false, {
      timeoutMs: 25,
      intervalMs: 5,
      description: "never",
    }),
    /Timeout waiting for never/
  );
});

test("waitForCondition treats 0 as a valid result", async () => {
  // Pseudocode:
  // - load utils module
  // - assert waitForCondition exists
  // - return false once, then return 0
  // - expect the resolved value to be 0
  const utils = await import("./utils.js");
  const waitForCondition = utils.waitForCondition as WaitForCondition | undefined;

  assert.equal(
    typeof waitForCondition,
    "function",
    "waitForCondition not implemented"
  );

  const waitForConditionFn = waitForCondition as WaitForCondition;

  let attempts = 0;
  const result = await waitForConditionFn(() => {
    attempts += 1;
    if (attempts < 2) return false;
    return 0;
  }, {
    timeoutMs: 50,
    intervalMs: 1,
    description: "zero",
  });

  assert.equal(result, 0);
  assert.ok(attempts >= 2);
});
