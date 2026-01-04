import { z } from "zod";

// ============================================================================
// Core Types
// ============================================================================

/**
 * A prompt with system message, user message, and variables.
 * Variables use {{variable}} syntax in the messages.
 */
export interface Prompt {
  id: string;
  name: string;
  version: number;
  systemPrompt: string;
  userMessage: string;
  variables: string[]; // Extracted from {{variable}} syntax
  model: string;
  createdAt: string; // ISO date string
  updatedAt: string;
}

/**
 * A single test case with variable values and optional grading criteria.
 */
export interface TestCase {
  id: string;
  variables: Record<string, string>;
  expectedOutput?: string; // For exact match grading
  gradingCriteria?: string; // For LLM grading
}

/**
 * Configuration for how to grade eval results.
 */
export interface GradingConfig {
  type: "exact_match" | "string_match" | "regex" | "llm" | "composite";
  // For string_match
  requiredStrings?: string[];
  forbiddenStrings?: string[];
  // For regex
  pattern?: string;
  flags?: string;
  // For LLM grading
  rubric?: string;
  scale?: { min: number; max: number };
  // For composite (multiple graders with logic)
  graders?: GradingConfig[];
  logic?: "and" | "or";
  weights?: number[];
}

/**
 * An evaluation suite containing a prompt and test cases.
 */
export interface EvalSuite {
  id: string;
  name: string;
  promptId: string;
  testCases: TestCase[];
  gradingConfig: GradingConfig;
  createdAt: string;
  updatedAt: string;
}

/**
 * Result for a single test case execution.
 */
export interface TestCaseResult {
  testCaseId: string;
  input: Record<string, string>;
  output: string;
  passed: boolean;
  score?: number;
  reasoning?: string; // LLM grading reasoning
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  error?: string;
}

/**
 * Full result of running an eval suite.
 */
export interface EvalResult {
  id: string;
  evalSuiteId: string;
  promptId: string;
  promptVersion: number;
  timestamp: string;
  model: string;
  results: TestCaseResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    errored: number;
    averageScore?: number;
    totalLatencyMs: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalCostUsd: number;
  };
}

// ============================================================================
// Zod Schemas for Validation
// ============================================================================

export const GradingConfigSchema: z.ZodType<GradingConfig> = z.lazy(() =>
  z.object({
    type: z.enum(["exact_match", "string_match", "regex", "llm", "composite"]),
    requiredStrings: z.array(z.string()).optional(),
    forbiddenStrings: z.array(z.string()).optional(),
    pattern: z.string().optional(),
    flags: z.string().optional(),
    rubric: z.string().optional(),
    scale: z
      .object({
        min: z.number(),
        max: z.number(),
      })
      .optional(),
    graders: z.array(GradingConfigSchema).optional(),
    logic: z.enum(["and", "or"]).optional(),
    weights: z.array(z.number()).optional(),
  })
);

export const TestCaseSchema = z.object({
  id: z.string(),
  variables: z.record(z.string()),
  expectedOutput: z.string().optional(),
  gradingCriteria: z.string().optional(),
});

export const PromptSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.number().int().positive(),
  systemPrompt: z.string(),
  userMessage: z.string(),
  variables: z.array(z.string()),
  model: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const EvalSuiteSchema = z.object({
  id: z.string(),
  name: z.string(),
  promptId: z.string(),
  testCases: z.array(TestCaseSchema),
  gradingConfig: GradingConfigSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const TestCaseResultSchema = z.object({
  testCaseId: z.string(),
  input: z.record(z.string()),
  output: z.string(),
  passed: z.boolean(),
  score: z.number().optional(),
  reasoning: z.string().optional(),
  latencyMs: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  costUsd: z.number(),
  error: z.string().optional(),
});

export const EvalResultSchema = z.object({
  id: z.string(),
  evalSuiteId: z.string(),
  promptId: z.string(),
  promptVersion: z.number(),
  timestamp: z.string(),
  model: z.string(),
  results: z.array(TestCaseResultSchema),
  summary: z.object({
    total: z.number(),
    passed: z.number(),
    failed: z.number(),
    errored: z.number(),
    averageScore: z.number().optional(),
    totalLatencyMs: z.number(),
    totalInputTokens: z.number(),
    totalOutputTokens: z.number(),
    totalCostUsd: z.number(),
  }),
});

// ============================================================================
// CLI Types
// ============================================================================

export interface CliOptions {
  json?: boolean;
}

// ============================================================================
// API Types
// ============================================================================

export interface ApiConfig {
  apiKey: string;
  maxConcurrent: number;
  defaultModel: string;
  gradingModel: string;
}

/**
 * Pre-execution cost estimate for an evaluation run.
 */
export interface CostEstimate {
  testCaseCount: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  promptCostUsd: number;
  gradingCostUsd: number;
  totalCostUsd: number;
  model: string;
  gradingModel: string;
}

// ============================================================================
// Grader Types
// ============================================================================

export interface GradeResult {
  passed: boolean;
  score?: number;
  reasoning?: string;
}

export interface Grader {
  grade(output: string, testCase: TestCase, config: GradingConfig): Promise<GradeResult>;
}

// ============================================================================
// Optimization Types
// ============================================================================

/**
 * Configuration for the prompt optimization loop.
 */
export interface OptimizeConfig {
  maxIterations: number; // Default: 5
  maxCostUsd: number; // Default: 10.0
  minImprovementPct: number; // Default: 5 (5% pass rate increase to continue)
  convergenceIterations: number; // Default: 2 (stop if no improvement for N iterations)
}

/**
 * A category of failures with common root cause.
 */
export interface FailureCategory {
  name: string; // e.g., "Missing key information", "Incorrect format"
  count: number;
  percentage: number;
  testCaseIds: string[];
  description?: string;
}

/**
 * A representative example of a failure for analysis.
 */
export interface FailureExample {
  testCaseId: string;
  input: Record<string, string>;
  output: string;
  reasoning: string; // From grader
}

/**
 * Analysis of failures from an evaluation run.
 */
export interface FailureAnalysis {
  totalFailed: number;
  failureCategories: FailureCategory[];
  commonPatterns: string[];
  representativeExamples: FailureExample[];
  suggestedFixes: string[];
}

/**
 * A specific change to apply to a prompt.
 */
export interface PromptChange {
  type: "add" | "modify" | "remove";
  location: string; // Description of where in the prompt
  before?: string; // Original text (for modify/remove)
  after?: string; // New text (for add/modify)
  rationale: string;
}

/**
 * Suggested improvements to a prompt.
 */
export interface PromptImprovement {
  systemPromptChanges: PromptChange[];
  userMessageChanges: PromptChange[];
  reasoning: string;
  expectedImpact?: string;
}

/**
 * A single iteration in the optimization loop.
 */
export interface OptimizationIteration {
  iteration: number;
  promptVersion: number;
  evalResultId: string;
  passRate: number;
  averageScore?: number;
  costUsd: number;
  failureAnalysis?: FailureAnalysis;
  improvement?: PromptImprovement;
  timestamp: string;
}

/**
 * Stop reason for optimization loop.
 */
export type OptimizationStopReason =
  | "max_iterations"
  | "cost_limit"
  | "converged"
  | "perfect_score"
  | "error";

/**
 * Complete optimization run result.
 */
export interface OptimizationRun {
  id: string;
  suiteId: string;
  promptId: string;
  startedAt: string;
  completedAt?: string;
  config: OptimizeConfig;
  iterations: OptimizationIteration[];
  bestIteration: number; // Index of best performing iteration
  bestPromptVersion: number;
  totalCostUsd: number;
  stopReason: OptimizationStopReason;
  summary: {
    startPassRate: number;
    endPassRate: number;
    improvement: number; // Percentage points
    iterationsRun: number;
    promptVersionsCreated: number;
    keyChanges: string[]; // Human-readable list of major improvements
  };
}

// ============================================================================
// Optimization Zod Schemas
// ============================================================================

export const OptimizeConfigSchema = z.object({
  maxIterations: z.number().int().positive().default(5),
  maxCostUsd: z.number().positive().default(10.0),
  minImprovementPct: z.number().min(0).max(100).default(5),
  convergenceIterations: z.number().int().positive().default(2),
});

export const FailureCategorySchema = z.object({
  name: z.string(),
  count: z.number().int().nonnegative(),
  percentage: z.number().min(0).max(100),
  testCaseIds: z.array(z.string()),
  description: z.string().optional(),
});

export const FailureExampleSchema = z.object({
  testCaseId: z.string(),
  input: z.record(z.string()),
  output: z.string(),
  reasoning: z.string(),
});

export const FailureAnalysisSchema = z.object({
  totalFailed: z.number().int().nonnegative(),
  failureCategories: z.array(FailureCategorySchema),
  commonPatterns: z.array(z.string()),
  representativeExamples: z.array(FailureExampleSchema),
  suggestedFixes: z.array(z.string()),
});

export const PromptChangeSchema = z.object({
  type: z.enum(["add", "modify", "remove"]),
  location: z.string(),
  before: z.string().optional(),
  after: z.string().optional(),
  rationale: z.string(),
});

export const PromptImprovementSchema = z.object({
  systemPromptChanges: z.array(PromptChangeSchema),
  userMessageChanges: z.array(PromptChangeSchema),
  reasoning: z.string(),
  expectedImpact: z.string().optional(),
});

export const OptimizationIterationSchema = z.object({
  iteration: z.number().int().nonnegative(),
  promptVersion: z.number().int().positive(),
  evalResultId: z.string(),
  passRate: z.number().min(0).max(1),
  averageScore: z.number().optional(),
  costUsd: z.number().nonnegative(),
  failureAnalysis: FailureAnalysisSchema.optional(),
  improvement: PromptImprovementSchema.optional(),
  timestamp: z.string(),
});

export const OptimizationRunSchema = z.object({
  id: z.string(),
  suiteId: z.string(),
  promptId: z.string(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
  config: OptimizeConfigSchema,
  iterations: z.array(OptimizationIterationSchema),
  bestIteration: z.number().int().nonnegative(),
  bestPromptVersion: z.number().int().positive(),
  totalCostUsd: z.number().nonnegative(),
  stopReason: z.enum([
    "max_iterations",
    "cost_limit",
    "converged",
    "perfect_score",
    "error",
  ]),
  summary: z.object({
    startPassRate: z.number().min(0).max(1),
    endPassRate: z.number().min(0).max(1),
    improvement: z.number(),
    iterationsRun: z.number().int().nonnegative(),
    promptVersionsCreated: z.number().int().nonnegative(),
    keyChanges: z.array(z.string()),
  }),
});
