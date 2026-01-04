import { Command } from "commander";
import { nanoid } from "nanoid";
import * as readline from "readline";
import { getSuite, saveSuite, listSuites, deleteSuite } from "../storage/suites.js";
import { getPrompt } from "../storage/prompts.js";
import { listResults, getResultsForComparison } from "../storage/results.js";
import { runEval, compareVersions, estimateEvalCost } from "../eval-runner.js";
import { describeGradingConfig } from "../graders/index.js";
import type { GradingConfig, CostEstimate, OptimizationRun } from "../types.js";
import {
  runOptimization,
  estimateOptimizationCost,
  DEFAULT_OPTIMIZE_CONFIG,
} from "../optimizer/index.js";

/**
 * Format a cost estimate for display.
 */
function formatCostEstimate(estimate: CostEstimate): string {
  const lines = [
    "Cost Estimate:",
    `  Test cases: ${estimate.testCaseCount}`,
    `  Model: ${estimate.model}`,
    `  Estimated input tokens: ~${estimate.estimatedInputTokens.toLocaleString()}`,
    `  Estimated output tokens: ~${estimate.estimatedOutputTokens.toLocaleString()} (500/case)`,
    `  Prompt cost: ~$${estimate.promptCostUsd.toFixed(4)}`,
  ];

  if (estimate.gradingCostUsd > 0) {
    lines.push(`  Grading cost: ~$${estimate.gradingCostUsd.toFixed(4)} (LLM grader, ${estimate.gradingModel})`);
  }

  lines.push(`  Total estimate: ~$${estimate.totalCostUsd.toFixed(4)}`);
  lines.push("");
  lines.push("Note: Estimates are ±20% accurate.");

  return lines.join("\n");
}

/**
 * Prompt user for confirmation.
 */
async function confirmPrompt(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${message} [Y/n] `, (answer) => {
      rl.close();
      const normalized = answer.trim().toLowerCase();
      resolve(normalized === "" || normalized === "y" || normalized === "yes");
    });
  });
}

export function createEvalCommand(): Command {
  const cmd = new Command("eval").description("Manage and run evaluations");

  cmd
    .command("create")
    .description("Create a new eval suite")
    .requiredOption("-p, --prompt-id <id>", "Prompt ID")
    .requiredOption("-n, --name <name>", "Suite name")
    .option("--grading <type>", "Grading type (exact_match, string_match, llm)", "llm")
    .option("--rubric <text>", "LLM grading rubric")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      promptId: string;
      name: string;
      grading: string;
      rubric?: string;
      json?: boolean;
    }) => {
      try {
        const prompt = await getPrompt(opts.promptId);
        if (!prompt) {
          console.error(`Prompt not found: ${opts.promptId}`);
          process.exit(1);
        }

        const gradingConfig: GradingConfig = {
          type: opts.grading as GradingConfig["type"],
        };

        if (opts.grading === "llm") {
          gradingConfig.rubric = opts.rubric ?? "Evaluate the response quality and correctness.";
          gradingConfig.scale = { min: 1, max: 5 };
        }

        const now = new Date().toISOString();
        const suite = {
          id: nanoid(8),
          name: opts.name,
          promptId: opts.promptId,
          testCases: [],
          gradingConfig,
          createdAt: now,
          updatedAt: now,
        };

        await saveSuite(suite);

        if (opts.json) {
          console.log(JSON.stringify(suite, null, 2));
        } else {
          console.log(`Created eval suite: ${suite.id}`);
          console.log(`  Name: ${suite.name}`);
          console.log(`  Prompt: ${prompt.name} (${prompt.id})`);
          console.log(`  Grading: ${describeGradingConfig(gradingConfig)}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("list")
    .description("List all eval suites")
    .option("--json", "Output as JSON")
    .action(async (opts: { json?: boolean }) => {
      try {
        const suites = await listSuites();

        if (opts.json) {
          console.log(JSON.stringify(suites, null, 2));
        } else if (suites.length === 0) {
          console.log("No eval suites found.");
        } else {
          console.log("Eval suites:");
          for (const s of suites) {
            console.log(`  ${s.id}: ${s.name} (${s.testCases.length} test cases)`);
          }
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("show")
    .description("Show eval suite details")
    .argument("<id>", "Suite ID")
    .option("--json", "Output as JSON")
    .action(async (id: string, opts: { json?: boolean }) => {
      try {
        const suite = await getSuite(id);
        if (!suite) {
          console.error(`Suite not found: ${id}`);
          process.exit(1);
        }

        const prompt = await getPrompt(suite.promptId);

        if (opts.json) {
          console.log(JSON.stringify({ suite, prompt }, null, 2));
        } else {
          console.log(`ID: ${suite.id}`);
          console.log(`Name: ${suite.name}`);
          console.log(`Prompt: ${prompt?.name ?? "Unknown"} (${suite.promptId})`);
          console.log(`Test cases: ${suite.testCases.length}`);
          console.log(`Grading: ${describeGradingConfig(suite.gradingConfig)}`);
          console.log(`Created: ${suite.createdAt}`);
          console.log(`Updated: ${suite.updatedAt}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("run")
    .description("Run an evaluation")
    .argument("<suite-id>", "Suite ID to run")
    .option("--model <model>", "Override model")
    .option("--dry-run", "Show cost estimate without running")
    .option("--max-cost <amount>", "Abort if estimate exceeds this amount (USD)")
    .option("-y, --yes", "Skip confirmation prompt")
    .option("--json", "Output as JSON")
    .action(async (suiteId: string, opts: {
      model?: string;
      dryRun?: boolean;
      maxCost?: string;
      yes?: boolean;
      json?: boolean;
    }) => {
      try {
        const suite = await getSuite(suiteId);
        if (!suite) {
          console.error(`Suite not found: ${suiteId}`);
          process.exit(1);
        }

        if (suite.testCases.length === 0) {
          console.error("Suite has no test cases. Add test cases first.");
          process.exit(1);
        }

        // Get cost estimate
        const estimate = await estimateEvalCost({
          suiteId,
          model: opts.model,
        });

        // Handle dry-run mode
        if (opts.dryRun) {
          if (opts.json) {
            console.log(JSON.stringify(estimate, null, 2));
          } else {
            console.log(formatCostEstimate(estimate));
          }
          return;
        }

        // Check max-cost threshold
        if (opts.maxCost) {
          const maxCost = parseFloat(opts.maxCost);
          if (isNaN(maxCost) || maxCost < 0) {
            console.error("Invalid --max-cost value. Must be a positive number.");
            process.exit(1);
          }
          if (estimate.totalCostUsd > maxCost) {
            console.error(`Estimated cost ($${estimate.totalCostUsd.toFixed(4)}) exceeds max-cost threshold ($${maxCost.toFixed(4)}). Aborting.`);
            process.exit(1);
          }
        }

        // Show estimate and confirm (unless --yes or --json)
        if (!opts.yes && !opts.json) {
          console.log(formatCostEstimate(estimate));
          console.log("");
          const confirmed = await confirmPrompt("Proceed with evaluation?");
          if (!confirmed) {
            console.log("Aborted.");
            return;
          }
          console.log("");
        }

        if (!opts.json) {
          console.log(`Running eval: ${suite.name} (${suite.testCases.length} test cases)`);
        }

        const result = await runEval({
          suiteId,
          model: opts.model,
          onProgress: opts.json
            ? undefined
            : (completed, total, tcResult) => {
                const status = tcResult.error
                  ? "ERR"
                  : tcResult.passed
                    ? "PASS"
                    : "FAIL";
                console.log(`  [${completed}/${total}] ${tcResult.testCaseId}: ${status}`);
              },
        });

        if (opts.json) {
          console.log(JSON.stringify(result, null, 2));
        } else {
          console.log("\nResults:");
          console.log(`  Passed: ${result.summary.passed}/${result.summary.total}`);
          console.log(`  Failed: ${result.summary.failed}`);
          console.log(`  Errored: ${result.summary.errored}`);
          if (result.summary.averageScore !== undefined) {
            console.log(`  Average score: ${(result.summary.averageScore * 100).toFixed(1)}%`);
          }
          console.log(`  Total latency: ${result.summary.totalLatencyMs}ms`);
          console.log(`  Actual cost: $${result.summary.totalCostUsd.toFixed(4)}`);
          console.log(`\nResult ID: ${result.id}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("compare")
    .description("Compare results across prompt versions")
    .argument("<suite-id>", "Suite ID")
    .requiredOption("-v, --versions <versions>", "Comma-separated version numbers")
    .option("--json", "Output as JSON")
    .action(async (suiteId: string, opts: {
      versions: string;
      json?: boolean;
    }) => {
      try {
        const versions = opts.versions.split(",").map((v) => parseInt(v.trim(), 10));
        const comparison = await getResultsForComparison(suiteId, versions);

        const results = Array.from(comparison.entries())
          .filter(([_, r]) => r !== undefined)
          .map(([v, r]) => ({ version: v, result: r! }));

        if (results.length === 0) {
          console.error("No results found for the specified versions.");
          process.exit(1);
        }

        if (opts.json) {
          console.log(JSON.stringify(results, null, 2));
        } else {
          console.log("Version Comparison:");
          console.log("-".repeat(60));

          for (const { version, result } of results) {
            const passRate = (result.summary.passed / result.summary.total) * 100;
            console.log(
              `  v${version}: ${passRate.toFixed(1)}% pass rate ` +
                `(${result.summary.passed}/${result.summary.total}), ` +
                `avg score: ${result.summary.averageScore?.toFixed(2) ?? "N/A"}`
            );
          }
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("delete")
    .description("Delete an eval suite")
    .argument("<id>", "Suite ID")
    .action(async (id: string) => {
      try {
        const deleted = await deleteSuite(id);

        if (deleted) {
          console.log(`Deleted eval suite: ${id}`);
        } else {
          console.error(`Suite not found: ${id}`);
          process.exit(1);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("optimize")
    .description("Run prompt optimization loop")
    .argument("<suite-id>", "Suite ID to optimize")
    .option("--max-iterations <n>", "Maximum optimization iterations", String(DEFAULT_OPTIMIZE_CONFIG.maxIterations))
    .option("--max-cost <amount>", "Maximum total cost in USD", String(DEFAULT_OPTIMIZE_CONFIG.maxCostUsd))
    .option("--min-improvement <pct>", "Minimum improvement % to continue", String(DEFAULT_OPTIMIZE_CONFIG.minImprovementPct))
    .option("--model <model>", "Override model for evaluation")
    .option("-y, --yes", "Skip confirmation prompt")
    .option("--json", "Output as JSON")
    .action(async (suiteId: string, opts: {
      maxIterations?: string;
      maxCost?: string;
      minImprovement?: string;
      model?: string;
      yes?: boolean;
      json?: boolean;
    }) => {
      try {
        const suite = await getSuite(suiteId);
        if (!suite) {
          console.error(`Suite not found: ${suiteId}`);
          process.exit(1);
        }

        if (suite.testCases.length === 0) {
          console.error("Suite has no test cases. Add test cases first.");
          process.exit(1);
        }

        const prompt = await getPrompt(suite.promptId);
        if (!prompt) {
          console.error(`Prompt not found: ${suite.promptId}`);
          process.exit(1);
        }

        // Parse config options
        const maxIterations = parseInt(opts.maxIterations ?? String(DEFAULT_OPTIMIZE_CONFIG.maxIterations), 10);
        const maxCostUsd = parseFloat(opts.maxCost ?? String(DEFAULT_OPTIMIZE_CONFIG.maxCostUsd));
        const minImprovementPct = parseFloat(opts.minImprovement ?? String(DEFAULT_OPTIMIZE_CONFIG.minImprovementPct));

        if (isNaN(maxIterations) || maxIterations < 1) {
          console.error("Invalid --max-iterations value. Must be a positive integer.");
          process.exit(1);
        }
        if (isNaN(maxCostUsd) || maxCostUsd <= 0) {
          console.error("Invalid --max-cost value. Must be a positive number.");
          process.exit(1);
        }
        if (isNaN(minImprovementPct) || minImprovementPct < 0) {
          console.error("Invalid --min-improvement value. Must be >= 0.");
          process.exit(1);
        }

        // Estimate cost
        const costEstimate = await estimateOptimizationCost(suiteId, maxIterations, opts.model);

        // Show plan and confirm (unless --yes or --json)
        if (!opts.yes && !opts.json) {
          console.log("Optimization Plan:");
          console.log(`  Suite: ${suite.name} (${suiteId})`);
          console.log(`  Prompt: ${prompt.name} v${prompt.version}`);
          console.log(`  Test cases: ${suite.testCases.length}`);
          console.log(`  Max iterations: ${maxIterations}`);
          console.log(`  Max cost: $${maxCostUsd.toFixed(2)}`);
          console.log(`  Min improvement: ${minImprovementPct}%`);
          console.log(`  Est. cost per iteration: ~$${costEstimate.perIterationCost.toFixed(4)}`);
          console.log(`  Est. max total cost: ~$${costEstimate.maxTotalCost.toFixed(4)}`);
          console.log("");

          const confirmed = await confirmPrompt("Proceed with optimization?");
          if (!confirmed) {
            console.log("Aborted.");
            return;
          }
          console.log("");
        }

        // Run optimization
        const result = await runOptimization({
          suiteId,
          model: opts.model,
          config: {
            maxIterations,
            maxCostUsd,
            minImprovementPct,
          },
          onProgress: opts.json
            ? undefined
            : (iteration, isComplete) => {
                if (!isComplete) {
                  const passRatePct = (iteration.passRate * 100).toFixed(1);
                  const prevIteration = iteration.iteration > 0
                    ? result.run.iterations[iteration.iteration - 1]
                    : undefined;
                  const delta = prevIteration
                    ? ` (${iteration.passRate > prevIteration.passRate ? "+" : ""}${((iteration.passRate - prevIteration.passRate) * 100).toFixed(1)}%)`
                    : "";

                  console.log(`Iteration ${iteration.iteration + 1}: v${iteration.promptVersion}`);
                  console.log(`  Pass rate: ${passRatePct}%${delta}`);
                  console.log(`  Cost: $${iteration.costUsd.toFixed(4)}`);

                  if (iteration.failureAnalysis && iteration.failureAnalysis.failureCategories.length > 0) {
                    console.log("  Failures:");
                    for (const cat of iteration.failureAnalysis.failureCategories.slice(0, 3)) {
                      console.log(`    - ${cat.name} (${cat.count})`);
                    }
                  }

                  if (iteration.improvement) {
                    const totalChanges =
                      iteration.improvement.systemPromptChanges.length +
                      iteration.improvement.userMessageChanges.length;
                    if (totalChanges > 0) {
                      console.log(`  Applying ${totalChanges} improvement(s)...`);
                    }
                  }
                  console.log("");
                }
              },
        });

        if (opts.json) {
          console.log(JSON.stringify(result.run, null, 2));
        } else {
          console.log("─".repeat(50));
          console.log("Optimization Complete!");
          console.log(`  ${result.message}`);
          console.log(`  Iterations: ${result.run.iterations.length}`);
          console.log(`  Total cost: $${result.run.totalCostUsd.toFixed(4)}`);
          console.log(`  Versions created: ${result.run.summary.promptVersionsCreated}`);
          console.log("");

          // Show trajectory
          if (result.run.iterations.length > 0) {
            const trajectory = result.run.iterations
              .map((it) => `v${it.promptVersion}:${(it.passRate * 100).toFixed(0)}%`)
              .join(" → ");
            console.log(`Trajectory: ${trajectory}`);
            console.log("");
          }

          // Show key changes
          if (result.run.summary.keyChanges.length > 0) {
            console.log("Key improvements:");
            for (const change of result.run.summary.keyChanges.slice(0, 5)) {
              console.log(`  - ${change}`);
            }
            console.log("");
          }

          // Recommendation
          const bestPassRate = (result.run.iterations[result.run.bestIteration]?.passRate ?? 0) * 100;
          console.log(`Recommendation: Use prompt version ${result.run.bestPromptVersion} (${bestPassRate.toFixed(1)}% pass rate)`);
          console.log(`Run ID: ${result.run.id}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  return cmd;
}
