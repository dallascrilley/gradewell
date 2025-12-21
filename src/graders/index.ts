import type { TestCase, GradingConfig, GradeResult, Grader } from "../types.js";
import { exactMatchGrade } from "./exact-match.js";
import { stringMatchGrade } from "./string-match.js";
import { regexGrade } from "./regex.js";
import { createLlmGrader } from "./llm.js";
import type Anthropic from "@anthropic-ai/sdk";

/**
 * Create a grader based on configuration.
 */
export function createGrader(
  config: GradingConfig,
  client?: Anthropic,
  model?: string
): Grader {
  return {
    async grade(
      output: string,
      testCase: TestCase,
      _config: GradingConfig
    ): Promise<GradeResult> {
      return gradeOutput(output, testCase, config, client, model);
    },
  };
}

/**
 * Grade an output using the specified configuration.
 */
export async function gradeOutput(
  output: string,
  testCase: TestCase,
  config: GradingConfig,
  client?: Anthropic,
  model?: string
): Promise<GradeResult> {
  switch (config.type) {
    case "exact_match":
      return exactMatchGrade(output, testCase);

    case "string_match":
      return stringMatchGrade(output, config);

    case "regex":
      return regexGrade(output, config);

    case "llm":
      if (!client) {
        throw new Error("LLM grading requires an Anthropic client");
      }
      const llmGrader = createLlmGrader(client, model);
      return llmGrader.grade(output, testCase, config);

    case "composite":
      return gradeComposite(output, testCase, config, client, model);

    default:
      throw new Error(`Unknown grading type: ${(config as GradingConfig).type}`);
  }
}

/**
 * Grade using composite (multiple graders).
 */
async function gradeComposite(
  output: string,
  testCase: TestCase,
  config: GradingConfig,
  client?: Anthropic,
  model?: string
): Promise<GradeResult> {
  if (!config.graders || config.graders.length === 0) {
    throw new Error("Composite grading requires at least one grader");
  }

  const logic = config.logic ?? "and";
  const weights = config.weights ?? config.graders.map(() => 1);

  const results: GradeResult[] = [];
  for (const graderConfig of config.graders) {
    const result = await gradeOutput(output, testCase, graderConfig, client, model);
    results.push(result);
  }

  // Combine results based on logic
  let passed: boolean;
  if (logic === "and") {
    passed = results.every((r) => r.passed);
  } else {
    passed = results.some((r) => r.passed);
  }

  // Calculate weighted average score
  let score: number | undefined;
  const scoredResults = results.filter((r) => r.score !== undefined);
  if (scoredResults.length > 0) {
    const totalWeight = weights.slice(0, scoredResults.length).reduce((a, b) => a + b, 0);
    score =
      scoredResults.reduce((sum, r, i) => {
        const weight = weights[i] ?? 1;
        return sum + (r.score ?? 0) * weight;
      }, 0) / totalWeight;
  }

  // Combine reasoning
  const reasoning = results
    .map((r, i) => `[Grader ${i + 1}]: ${r.reasoning ?? (r.passed ? "Passed" : "Failed")}`)
    .join("\n");

  return { passed, score, reasoning };
}

/**
 * Get a human-readable description of a grading config.
 */
export function describeGradingConfig(config: GradingConfig): string {
  switch (config.type) {
    case "exact_match":
      return "Exact match against expected output";

    case "string_match": {
      const parts: string[] = [];
      if (config.requiredStrings?.length) {
        parts.push(`Must contain: ${config.requiredStrings.join(", ")}`);
      }
      if (config.forbiddenStrings?.length) {
        parts.push(`Must not contain: ${config.forbiddenStrings.join(", ")}`);
      }
      return parts.join("; ") || "String match (no criteria specified)";
    }

    case "regex":
      return `Regex match: ${config.pattern}`;

    case "llm":
      return `LLM grading: ${config.rubric?.slice(0, 100)}...`;

    case "composite":
      return `Composite (${config.logic ?? "and"}): ${config.graders?.length ?? 0} graders`;

    default:
      return "Unknown grading type";
  }
}
