import type { GradingConfig, GradeResult } from "../types.js";

/**
 * Grade output using regex pattern matching.
 */
export function regexGrade(output: string, config: GradingConfig): GradeResult {
  if (!config.pattern) {
    return {
      passed: false,
      reasoning: "No regex pattern specified",
    };
  }

  try {
    const regex = new RegExp(config.pattern, config.flags);
    const passed = regex.test(output);

    return {
      passed,
      score: passed ? 1 : 0,
      reasoning: passed
        ? `Output matches pattern: ${config.pattern}`
        : `Output does not match pattern: ${config.pattern}`,
    };
  } catch (error) {
    return {
      passed: false,
      reasoning: `Invalid regex pattern: ${(error as Error).message}`,
    };
  }
}
