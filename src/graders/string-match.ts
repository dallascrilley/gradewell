import type { GradingConfig, GradeResult } from "../types.js";

/**
 * Grade output using string matching (required/forbidden substrings).
 */
export function stringMatchGrade(output: string, config: GradingConfig): GradeResult {
  const normalizedOutput = output.toLowerCase();
  const issues: string[] = [];

  // Check required strings
  if (config.requiredStrings) {
    for (const required of config.requiredStrings) {
      if (!normalizedOutput.includes(required.toLowerCase())) {
        issues.push(`Missing required string: "${required}"`);
      }
    }
  }

  // Check forbidden strings
  if (config.forbiddenStrings) {
    for (const forbidden of config.forbiddenStrings) {
      if (normalizedOutput.includes(forbidden.toLowerCase())) {
        issues.push(`Contains forbidden string: "${forbidden}"`);
      }
    }
  }

  const passed = issues.length === 0;

  // Calculate score based on how many checks passed
  const totalChecks =
    (config.requiredStrings?.length ?? 0) + (config.forbiddenStrings?.length ?? 0);
  const passedChecks = totalChecks - issues.length;
  const score = totalChecks > 0 ? passedChecks / totalChecks : 1;

  return {
    passed,
    score,
    reasoning: passed ? "All string match criteria satisfied" : issues.join("\n"),
  };
}
