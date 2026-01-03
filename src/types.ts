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
