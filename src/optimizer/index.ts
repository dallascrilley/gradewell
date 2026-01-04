import { nanoid } from "nanoid";
import type Anthropic from "@anthropic-ai/sdk";
import type {
  OptimizeConfig,
  OptimizationRun,
  OptimizationIteration,
  PromptImprovement,
  OptimizationStopReason,
} from "../types.js";
import { getPrompt } from "../storage/prompts.js";
import { getSuite } from "../storage/suites.js";
import {
  saveOptimizationRun,
  updateOptimizationRun,
} from "../storage/optimization.js";
import { runEval, estimateEvalCost } from "../eval-runner.js";
import { createClient, getApiConfig } from "../api/anthropic.js";
import { analyzeFailures } from "./analyzer.js";
import { generateImprovement, applyImprovement } from "./improver.js";

/**
 * Default optimization configuration.
 */
export const DEFAULT_OPTIMIZE_CONFIG: OptimizeConfig = {
  maxIterations: 5,
  maxCostUsd: 10.0,
  minImprovementPct: 5,
  convergenceIterations: 2,
};

export interface OptimizeOptions {
  suiteId: string;
  config?: Partial<OptimizeConfig>;
  model?: string;
  client?: Anthropic;
  onProgress?: (iteration: OptimizationIteration, isComplete: boolean) => void;
}

export interface OptimizeResult {
  run: OptimizationRun;
  success: boolean;
  message: string;
}

/**
 * Run the prompt optimization loop.
 */
export async function runOptimization(
  options: OptimizeOptions
): Promise<OptimizeResult> {
  const { suiteId, config: partialConfig, model: overrideModel, onProgress } = options;

  // Merge config with defaults
  const config: OptimizeConfig = {
    ...DEFAULT_OPTIMIZE_CONFIG,
    ...partialConfig,
  };

  // Load suite and validate
  const suite = await getSuite(suiteId);
  if (!suite) {
    throw new Error(`Eval suite not found: ${suiteId}`);
  }

  const initialPrompt = await getPrompt(suite.promptId);
  if (!initialPrompt) {
    throw new Error(`Prompt not found: ${suite.promptId}`);
  }

  const apiConfig = getApiConfig();
  const client = options.client ?? createClient(apiConfig);
  const model = overrideModel ?? initialPrompt.model ?? apiConfig.defaultModel;

  // Initialize optimization run
  const run: OptimizationRun = {
    id: nanoid(8),
    suiteId,
    promptId: suite.promptId,
    startedAt: new Date().toISOString(),
    config,
    iterations: [],
    bestIteration: 0,
    bestPromptVersion: initialPrompt.version,
    totalCostUsd: 0,
    stopReason: "max_iterations",
    summary: {
      startPassRate: 0,
      endPassRate: 0,
      improvement: 0,
      iterationsRun: 0,
      promptVersionsCreated: 0,
      keyChanges: [],
    },
  };

  const previousImprovements: PromptImprovement[] = [];
  let currentPromptId = suite.promptId;
  let stopReason: OptimizationStopReason = "max_iterations";

  try {
    for (let i = 0; i < config.maxIterations; i++) {
      const iterationStart = new Date().toISOString();

      // Check cost limit before running
      const costEstimate = await estimateEvalCost({ suiteId, model });
      if (run.totalCostUsd + costEstimate.totalCostUsd > config.maxCostUsd) {
        stopReason = "cost_limit";
        break;
      }

      // Get current prompt
      const currentPrompt = await getPrompt(currentPromptId);
      if (!currentPrompt) {
        throw new Error(`Prompt not found: ${currentPromptId}`);
      }

      // Run evaluation
      const evalResult = await runEval({
        suiteId,
        model,
        client,
        savePartialResults: false,
      });

      const passRate = evalResult.summary.passed / evalResult.summary.total;

      // Create iteration record
      const iteration: OptimizationIteration = {
        iteration: i,
        promptVersion: currentPrompt.version,
        evalResultId: evalResult.id,
        passRate,
        averageScore: evalResult.summary.averageScore,
        costUsd: evalResult.summary.totalCostUsd,
        timestamp: iterationStart,
      };

      run.iterations.push(iteration);
      run.totalCostUsd += evalResult.summary.totalCostUsd;

      // Update best iteration if this is the best so far
      if (passRate > (run.iterations[run.bestIteration]?.passRate ?? 0)) {
        run.bestIteration = i;
        run.bestPromptVersion = currentPrompt.version;
      }

      // Report progress
      if (onProgress) {
        onProgress(iteration, false);
      }

      // Check for perfect score
      if (passRate >= 1.0) {
        stopReason = "perfect_score";
        break;
      }

      // Check for convergence (plateau)
      const convergenceCheck = checkConvergence(run.iterations, config);
      if (convergenceCheck.converged) {
        stopReason = "converged";
        break;
      }

      // If this is the last iteration, don't analyze/improve
      if (i === config.maxIterations - 1) {
        break;
      }

      // Analyze failures
      const failureAnalysis = await analyzeFailures(
        client,
        evalResult,
        suite.testCases,
        model
      );
      iteration.failureAnalysis = failureAnalysis;

      // Generate improvements
      const improvement = await generateImprovement(
        client,
        currentPrompt,
        failureAnalysis,
        previousImprovements,
        model
      );
      iteration.improvement = improvement;

      // Apply improvements
      const newPrompt = await applyImprovement(
        currentPromptId,
        currentPrompt,
        improvement
      );

      if (newPrompt) {
        previousImprovements.push(improvement);
        run.summary.promptVersionsCreated++;

        // Collect key changes
        const changes = [
          ...improvement.systemPromptChanges.map(
            (c) => `[SYSTEM] ${c.type}: ${c.rationale}`
          ),
          ...improvement.userMessageChanges.map(
            (c) => `[USER] ${c.type}: ${c.rationale}`
          ),
        ];
        run.summary.keyChanges.push(...changes.slice(0, 3));
      }

      // Save intermediate state
      await updateOptimizationRun(run);
    }
  } catch (error) {
    stopReason = "error";
    run.summary.keyChanges.push(`Error: ${(error as Error).message}`);
  }

  // Finalize run
  run.stopReason = stopReason;
  run.completedAt = new Date().toISOString();
  run.summary.iterationsRun = run.iterations.length;

  if (run.iterations.length > 0) {
    run.summary.startPassRate = run.iterations[0]?.passRate ?? 0;
    run.summary.endPassRate = run.iterations[run.iterations.length - 1]?.passRate ?? 0;
    run.summary.improvement =
      (run.summary.endPassRate - run.summary.startPassRate) * 100;
  }

  // Save final result
  await saveOptimizationRun(run);

  // Report completion
  if (onProgress && run.iterations.length > 0) {
    onProgress(run.iterations[run.iterations.length - 1]!, true);
  }

  const success =
    run.summary.improvement > 0 || run.stopReason === "perfect_score";
  const message = formatStopReason(run);

  return { run, success, message };
}

/**
 * Check if the optimization has converged (plateau).
 */
function checkConvergence(
  iterations: OptimizationIteration[],
  config: OptimizeConfig
): { converged: boolean; reason?: string } {
  if (iterations.length < config.convergenceIterations) {
    return { converged: false };
  }

  // Check recent iterations for improvement
  const recent = iterations.slice(-config.convergenceIterations);
  const improvements: number[] = [];

  for (let i = 1; i < recent.length; i++) {
    const prev = recent[i - 1];
    const curr = recent[i];
    if (prev && curr) {
      const delta = (curr.passRate - prev.passRate) * 100;
      improvements.push(delta);
    }
  }

  // Converged if all recent improvements are below threshold
  const allBelowThreshold = improvements.every(
    (imp) => imp < config.minImprovementPct
  );

  if (allBelowThreshold && improvements.length >= config.convergenceIterations - 1) {
    return {
      converged: true,
      reason: `Pass rate plateau (< ${config.minImprovementPct}% improvement for ${config.convergenceIterations} iterations)`,
    };
  }

  return { converged: false };
}

/**
 * Find the best performing iteration.
 */
export function findBestIteration(
  iterations: OptimizationIteration[]
): number {
  if (iterations.length === 0) return 0;

  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < iterations.length; i++) {
    const iter = iterations[i];
    if (!iter) continue;
    // Combine pass rate and average score for ranking
    const score = iter.passRate + (iter.averageScore ?? 0);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestIdx;
}

/**
 * Format stop reason for display.
 */
function formatStopReason(run: OptimizationRun): string {
  const bestPassRate = (run.iterations[run.bestIteration]?.passRate ?? 0) * 100;

  switch (run.stopReason) {
    case "perfect_score":
      return `Achieved 100% pass rate in ${run.iterations.length} iterations`;
    case "converged":
      return `Converged at ${bestPassRate.toFixed(1)}% pass rate (no significant improvement)`;
    case "cost_limit":
      return `Stopped at cost limit ($${run.totalCostUsd.toFixed(2)}). Best: ${bestPassRate.toFixed(1)}%`;
    case "max_iterations":
      return `Completed ${run.iterations.length} iterations. Best: ${bestPassRate.toFixed(1)}%`;
    case "error":
      return `Stopped due to error. Best: ${bestPassRate.toFixed(1)}%`;
    default:
      return `Optimization complete. Best: ${bestPassRate.toFixed(1)}%`;
  }
}

/**
 * Estimate total cost for an optimization run.
 */
export async function estimateOptimizationCost(
  suiteId: string,
  maxIterations: number,
  model?: string
): Promise<{ perIterationCost: number; maxTotalCost: number }> {
  const estimate = await estimateEvalCost({ suiteId, model });

  // Each iteration includes: eval cost + analysis cost + improvement cost
  // Analysis and improvement are roughly 2x the eval cost
  const perIterationCost = estimate.totalCostUsd * 2;

  return {
    perIterationCost,
    maxTotalCost: perIterationCost * maxIterations,
  };
}
