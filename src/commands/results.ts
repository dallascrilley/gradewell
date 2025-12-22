import { Command } from "commander";
import { listResults, getResultById, resultsToCSV } from "../storage/results.js";
import { getSuite } from "../storage/suites.js";

export function createResultsCommand(): Command {
  const cmd = new Command("results").description("Manage evaluation results");

  cmd
    .command("list")
    .description("List all results for a suite")
    .requiredOption("-s, --suite-id <id>", "Suite ID")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      suiteId: string;
      json?: boolean;
    }) => {
      try {
        const suite = await getSuite(opts.suiteId);
        if (!suite) {
          console.error(`Suite not found: ${opts.suiteId}`);
          process.exit(1);
        }

        const results = await listResults(opts.suiteId);

        if (opts.json) {
          console.log(JSON.stringify(results, null, 2));
        } else if (results.length === 0) {
          console.log(`No results found for suite: ${suite.name}`);
        } else {
          console.log(`Results for suite: ${suite.name} (${opts.suiteId})`);
          for (const r of results) {
            const passRate = (r.summary.passed / r.summary.total) * 100;
            console.log(
              `  ${r.id}: v${r.promptVersion} - ${passRate.toFixed(1)}% pass ` +
                `(${r.summary.passed}/${r.summary.total}) - ${r.timestamp}`
            );
          }
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("show")
    .description("Show detailed result")
    .argument("<id>", "Result ID")
    .requiredOption("-s, --suite-id <id>", "Suite ID")
    .option("--json", "Output as JSON")
    .action(async (id: string, opts: {
      suiteId: string;
      json?: boolean;
    }) => {
      try {
        const result = await getResultById(opts.suiteId, id);
        if (!result) {
          console.error(`Result not found: ${id}`);
          process.exit(1);
        }

        if (opts.json) {
          console.log(JSON.stringify(result, null, 2));
        } else {
          console.log(`Result ID: ${result.id}`);
          console.log(`Suite: ${result.evalSuiteId}`);
          console.log(`Prompt: ${result.promptId} (v${result.promptVersion})`);
          console.log(`Model: ${result.model}`);
          console.log(`Timestamp: ${result.timestamp}`);
          console.log("\nSummary:");
          console.log(`  Total: ${result.summary.total}`);
          console.log(`  Passed: ${result.summary.passed}`);
          console.log(`  Failed: ${result.summary.failed}`);
          console.log(`  Errored: ${result.summary.errored}`);
          if (result.summary.averageScore !== undefined) {
            console.log(`  Average Score: ${(result.summary.averageScore * 100).toFixed(1)}%`);
          }
          console.log(`  Total Latency: ${result.summary.totalLatencyMs}ms`);
          console.log(`  Total Cost: $${result.summary.totalCostUsd.toFixed(4)}`);

          console.log("\nTest Case Results:");
          for (const tcr of result.results) {
            const status = tcr.error
              ? `❌ Error: ${tcr.error}`
              : tcr.passed
                ? "✅ Pass"
                : "❌ Fail";
            console.log(`  ${tcr.testCaseId}: ${status}`);
            if (tcr.score !== undefined) {
              console.log(`    Score: ${(tcr.score * 100).toFixed(1)}%`);
            }
            if (tcr.reasoning) {
              console.log(`    Reasoning: ${tcr.reasoning.slice(0, 100)}...`);
            }
          }
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("export")
    .description("Export results as CSV")
    .requiredOption("-s, --suite-id <id>", "Suite ID")
    .option("-o, --output <path>", "Output file path")
    .option("--result-id <id>", "Specific result ID (default: latest)")
    .action(async (opts: {
      suiteId: string;
      output?: string;
      resultId?: string;
    }) => {
      try {
        const results = await listResults(opts.suiteId);
        if (results.length === 0) {
          console.error(`No results found for suite: ${opts.suiteId}`);
          process.exit(1);
        }

        const result = opts.resultId
          ? results.find((r) => r.id === opts.resultId)
          : results[0]; // Latest

        if (!result) {
          console.error(`Result not found: ${opts.resultId}`);
          process.exit(1);
        }

        const csv = resultsToCSV(result);

        if (opts.output) {
          const { writeFile } = await import("fs/promises");
          await writeFile(opts.output, csv, "utf-8");
          console.log(`Exported to: ${opts.output}`);
        } else {
          console.log(csv);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  return cmd;
}
