import { nanoid } from "nanoid";
import type { TestCase } from "../types.js";

export { loadTestCasesFromFile, loadTestCasesFromJson } from "./template.js";
export { generateTestCases } from "./llm.js";

/**
 * Create a test case with auto-generated ID.
 */
export function createTestCase(
  variables: Record<string, string>,
  options?: {
    expectedOutput?: string;
    gradingCriteria?: string;
  }
): TestCase {
  return {
    id: nanoid(8),
    variables,
    expectedOutput: options?.expectedOutput,
    gradingCriteria: options?.gradingCriteria,
  };
}

/**
 * Validate test case variables against required variables.
 */
export function validateTestCase(
  testCase: TestCase,
  requiredVariables: string[]
): { valid: boolean; missing: string[]; extra: string[] } {
  const providedVars = Object.keys(testCase.variables);
  const missing = requiredVariables.filter((v) => !providedVars.includes(v));
  const extra = providedVars.filter((v) => !requiredVariables.includes(v));

  return {
    valid: missing.length === 0,
    missing,
    extra,
  };
}

/**
 * Validate all test cases in a suite.
 */
export function validateTestCases(
  testCases: TestCase[],
  requiredVariables: string[]
): { valid: boolean; errors: Array<{ testCaseId: string; issues: string[] }> } {
  const errors: Array<{ testCaseId: string; issues: string[] }> = [];

  for (const tc of testCases) {
    const validation = validateTestCase(tc, requiredVariables);
    const issues: string[] = [];

    if (validation.missing.length > 0) {
      issues.push(`Missing variables: ${validation.missing.join(", ")}`);
    }
    if (validation.extra.length > 0) {
      issues.push(`Extra variables (warning): ${validation.extra.join(", ")}`);
    }

    if (issues.length > 0) {
      errors.push({ testCaseId: tc.id, issues });
    }
  }

  return {
    valid: errors.every((e) => !e.issues.some((i) => i.startsWith("Missing"))),
    errors,
  };
}
