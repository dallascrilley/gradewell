import type { TestCase, GradeResult } from "../types.js";

/**
 * Grade output using exact match comparison.
 */
export function exactMatchGrade(output: string, testCase: TestCase): GradeResult {
  if (!testCase.expectedOutput) {
    return {
      passed: false,
      reasoning: "No expected output specified for exact match grading",
    };
  }

  const normalizedOutput = output.trim();
  const normalizedExpected = testCase.expectedOutput.trim();
  const passed = normalizedOutput === normalizedExpected;

  return {
    passed,
    score: passed ? 1 : 0,
    reasoning: passed
      ? "Output exactly matches expected"
      : `Output does not match expected.\nExpected: "${normalizedExpected.slice(0, 200)}${normalizedExpected.length > 200 ? "..." : ""}"\nGot: "${normalizedOutput.slice(0, 200)}${normalizedOutput.length > 200 ? "..." : ""}"`,
  };
}
