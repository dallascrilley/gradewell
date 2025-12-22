import { nanoid } from "nanoid";
import type Anthropic from "@anthropic-ai/sdk";
import type { Prompt, EvalSuite, EvalResult, TestCaseResult } from "./types.js";
import { getPrompt } from "./storage/prompts.js";
import { getSuite } from "./storage/suites.js";
import { saveResult } from "./storage/results.js";
import { substituteVariables } from "./prompts/index.js";
import { gradeOutput } from "./graders/index.js";
import {
  createClient,
  getApiConfig,
  calculateCost,
  RateLimiter,
  withRetry,
  executePrompt,
} from "./api/anthropic.js";

/**
 * Queue for serializing save operations to prevent race conditions.
 */
class SaveQueue {
  private queue: Promise<void> = Promise.resolve();

  /**
   * Enqueue a save operation to run after previous operations complete.
   */
  enqueue(fn: () => Promise<void>): Promise<void> {
    // Pseudocode:
    // 1) Wait for prior queue to settle (ignore errors).
    // 2) Run this operation once.
    // 3) Keep the queue alive for future operations.
    const run = this.queue.catch(() => undefined).then(fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  /**
   * Wait for all queued operations to complete.
   */
  drain(): Promise<void> {
    return this.queue;
  }
}

export interface RunEvalOptions {
  suiteId: string;
  model?: string;
  client?: Anthropic;
  onProgress?: (completed: number, total: number, result: TestCaseResult) => void;
  savePartialResults?: boolean;
}

/**
 * Run an evaluation suite.
 */
export async function runEval(options: RunEvalOptions): Promise<EvalResult> {
  const {
    suiteId,
    model: overrideModel,
    client: providedClient,
    onProgress,
    savePartialResults = true,
  } = options;

  // Load suite and prompt
  const suite = await getSuite(suiteId);
  if (!suite) {
    throw new Error(`Eval suite not found: ${suiteId}`);
  }

  const prompt = await getPrompt(suite.promptId);
  if (!prompt) {
    throw new Error(`Prompt not found: ${suite.promptId}`);
  }

  const config = getApiConfig();
  const client = providedClient ?? createClient(config);
  const model = overrideModel ?? prompt.model ?? config.defaultModel;
  const rateLimiter = new RateLimiter(config.maxConcurrent);
  const saveQueue = new SaveQueue();

  // Initialize result
  const evalResult: EvalResult = {
    id: nanoid(8),
    evalSuiteId: suiteId,
    promptId: prompt.id,
    promptVersion: prompt.version,
    timestamp: new Date().toISOString(),
    model,
    results: [],
    summary: {
      total: suite.testCases.length,
      passed: 0,
      failed: 0,
      errored: 0,
      totalLatencyMs: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCostUsd: 0,
    },
  };

  // Run test cases in parallel with rate limiting
  const testCasePromises = suite.testCases.map((testCase) =>
    rateLimiter.withLimit(async () => {
      const result = await runTestCase(
        client,
        prompt,
        testCase.id,
        testCase.variables,
        model,
        suite
      );

      evalResult.results.push(result);

      // Update summary
      if (result.error) {
        evalResult.summary.errored++;
      } else if (result.passed) {
        evalResult.summary.passed++;
      } else {
        evalResult.summary.failed++;
      }
      evalResult.summary.totalLatencyMs += result.latencyMs;
      evalResult.summary.totalInputTokens += result.inputTokens;
      evalResult.summary.totalOutputTokens += result.outputTokens;
      evalResult.summary.totalCostUsd += result.costUsd;

      // Callback progress
      if (onProgress) {
        onProgress(evalResult.results.length, suite.testCases.length, result);
      }

      // Save partial results (fire-and-forget, serialized to prevent race conditions)
      if (savePartialResults) {
        saveQueue.enqueue(() => saveResult(evalResult));
      }

      return result;
    })
  );

  await Promise.all(testCasePromises);

  // Ensure all partial saves complete before final save
  await saveQueue.drain();

  // Calculate average score
  const scoredResults = evalResult.results.filter((r) => r.score !== undefined);
  if (scoredResults.length > 0) {
    evalResult.summary.averageScore =
      scoredResults.reduce((sum, r) => sum + (r.score ?? 0), 0) / scoredResults.length;
  }

  // Save final result
  await saveResult(evalResult);

  return evalResult;
}

/**
 * Run a single test case.
 */
async function runTestCase(
  client: Anthropic,
  prompt: Prompt,
  testCaseId: string,
  variables: Record<string, string>,
  model: string,
  suite: EvalSuite
): Promise<TestCaseResult> {
  const testCase = suite.testCases.find((tc) => tc.id === testCaseId);
  if (!testCase) {
    return {
      testCaseId,
      input: variables,
      output: "",
      passed: false,
      latencyMs: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      error: `Test case not found: ${testCaseId}`,
    };
  }

  try {
    // Substitute variables
    const systemPrompt = substituteVariables(prompt.systemPrompt, variables);
    const userMessage = substituteVariables(prompt.userMessage, variables);

    // Execute prompt with retry
    const execution = await withRetry(() =>
      executePrompt(client, model, systemPrompt, userMessage)
    );

    // Grade the output
    const gradeResult = await gradeOutput(
      execution.output,
      testCase,
      suite.gradingConfig,
      client
    );

    return {
      testCaseId,
      input: variables,
      output: execution.output,
      passed: gradeResult.passed,
      score: gradeResult.score,
      reasoning: gradeResult.reasoning,
      latencyMs: execution.latencyMs,
      inputTokens: execution.inputTokens,
      outputTokens: execution.outputTokens,
      costUsd: calculateCost(model, execution.inputTokens, execution.outputTokens),
    };
  } catch (error) {
    return {
      testCaseId,
      input: variables,
      output: "",
      passed: false,
      latencyMs: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      error: (error as Error).message,
    };
  }
}

/**
 * Compare results across prompt versions.
 */
export interface VersionComparison {
  versions: number[];
  testCaseId: string;
  results: Array<{
    version: number;
    passed: boolean;
    score?: number;
    latencyMs: number;
    output: string;
  }>;
}

export function compareVersions(
  results: EvalResult[],
  versions: number[]
): VersionComparison[] {
  // Group by test case ID
  const byTestCase = new Map<string, VersionComparison>();

  for (const result of results) {
    if (!versions.includes(result.promptVersion)) {
      continue;
    }

    for (const tcResult of result.results) {
      let comparison = byTestCase.get(tcResult.testCaseId);
      if (!comparison) {
        comparison = {
          versions,
          testCaseId: tcResult.testCaseId,
          results: [],
        };
        byTestCase.set(tcResult.testCaseId, comparison);
      }

      comparison.results.push({
        version: result.promptVersion,
        passed: tcResult.passed,
        score: tcResult.score,
        latencyMs: tcResult.latencyMs,
        output: tcResult.output,
      });
    }
  }

  return Array.from(byTestCase.values());
}
