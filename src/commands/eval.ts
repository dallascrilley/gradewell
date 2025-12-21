import { Command } from "commander";
import { nanoid } from "nanoid";
import { getSuite, saveSuite, listSuites, deleteSuite } from "../storage/suites.js";
import { getPrompt } from "../storage/prompts.js";
import { listResults, getResultsForComparison } from "../storage/results.js";
import { runEval, compareVersions } from "../eval-runner.js";
import { describeGradingConfig } from "../graders/index.js";
import type { GradingConfig } from "../types.js";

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
    .option("--json", "Output as JSON")
    .action(async (suiteId: string, opts: {
      model?: string;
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
                  ? "❌ Error"
                  : tcResult.passed
                    ? "✅ Pass"
                    : "❌ Fail";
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
          console.log(`  Total cost: $${result.summary.totalCostUsd.toFixed(4)}`);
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

  return cmd;
}
