import { Command } from "commander";
import { nanoid } from "nanoid";
import { getPrompt } from "../storage/prompts.js";
import { getSuite, saveSuite } from "../storage/suites.js";
import { loadTestCasesFromFile, generateTestCases } from "../generators/index.js";
import { createClient, getApiConfig } from "../api/anthropic.js";
import type { EvalSuite, TestCase, GradingConfig } from "../types.js";

export function createTestCaseCommand(): Command {
  const cmd = new Command("testcase").description("Manage test cases");

  cmd
    .command("generate")
    .description("Generate test cases using Claude")
    .requiredOption("-p, --prompt-id <id>", "Prompt ID to generate test cases for")
    .requiredOption("-d, --description <text>", "Description of desired test coverage")
    .option("-c, --count <number>", "Number of test cases to generate", "5")
    .option("--no-edge-cases", "Skip edge case generation")
    .option("-s, --suite-name <name>", "Create a new suite with this name")
    .option("--suite-id <id>", "Add to existing suite")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      promptId: string;
      description: string;
      count: string;
      edgeCases: boolean;
      suiteName?: string;
      suiteId?: string;
      json?: boolean;
    }) => {
      try {
        const prompt = await getPrompt(opts.promptId);
        if (!prompt) {
          console.error(`Prompt not found: ${opts.promptId}`);
          process.exit(1);
        }

        const config = getApiConfig();
        const client = createClient(config);

        const count = parseInt(opts.count, 10);
        if (isNaN(count) || count < 1 || count > 1000) {
          console.error("--count must be a positive integer between 1 and 1000");
          process.exit(1);
        }

        if (!opts.json) {
          console.log(`Generating ${count} test cases for prompt: ${prompt.name}...`);
        }

        const testCases = await generateTestCases(client, {
          prompt,
          description: opts.description,
          count,
          includeEdgeCases: opts.edgeCases,
        });

        // Create or update suite
        let suite: EvalSuite;
        if (opts.suiteId) {
          const existing = await getSuite(opts.suiteId);
          if (!existing) {
            console.error(`Suite not found: ${opts.suiteId}`);
            process.exit(1);
          }
          existing.testCases.push(...testCases);
          existing.updatedAt = new Date().toISOString();
          await saveSuite(existing);
          suite = existing;
        } else {
          const now = new Date().toISOString();
          suite = {
            id: nanoid(8),
            name: opts.suiteName ?? `${prompt.name} Eval Suite`,
            promptId: prompt.id,
            testCases,
            gradingConfig: { type: "llm", rubric: "Evaluate the response quality" },
            createdAt: now,
            updatedAt: now,
          };
          await saveSuite(suite);
        }

        if (opts.json) {
          console.log(JSON.stringify({ suite, testCases }, null, 2));
        } else {
          console.log(`Generated ${testCases.length} test cases`);
          console.log(`Suite ID: ${suite.id}`);
          console.log(`Suite name: ${suite.name}`);
          console.log(`Total test cases in suite: ${suite.testCases.length}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("add")
    .description("Add test cases from a file")
    .requiredOption("-s, --suite-id <id>", "Suite ID to add test cases to")
    .requiredOption("-f, --file <path>", "JSON file with test cases")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      suiteId: string;
      file: string;
      json?: boolean;
    }) => {
      try {
        const suite = await getSuite(opts.suiteId);
        if (!suite) {
          console.error(`Suite not found: ${opts.suiteId}`);
          process.exit(1);
        }

        const testCases = await loadTestCasesFromFile(opts.file);
        suite.testCases.push(...testCases);
        suite.updatedAt = new Date().toISOString();
        await saveSuite(suite);

        if (opts.json) {
          console.log(JSON.stringify({ added: testCases.length, suite }, null, 2));
        } else {
          console.log(`Added ${testCases.length} test cases to suite: ${suite.id}`);
          console.log(`Total test cases in suite: ${suite.testCases.length}`);
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("list")
    .description("List test cases in a suite")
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

        if (opts.json) {
          console.log(JSON.stringify(suite.testCases, null, 2));
        } else {
          console.log(`Suite: ${suite.name} (${suite.id})`);
          console.log(`Test cases (${suite.testCases.length}):`);
          for (const tc of suite.testCases) {
            const varSummary = Object.entries(tc.variables)
              .map(([k, v]) => `${k}="${v.slice(0, 30)}${v.length > 30 ? "..." : ""}"`)
              .join(", ");
            console.log(`  ${tc.id}: ${varSummary}`);
          }
        }
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  cmd
    .command("remove")
    .description("Remove a test case from a suite")
    .requiredOption("-s, --suite-id <id>", "Suite ID")
    .requiredOption("-t, --test-case-id <id>", "Test case ID to remove")
    .action(async (opts: {
      suiteId: string;
      testCaseId: string;
    }) => {
      try {
        const suite = await getSuite(opts.suiteId);
        if (!suite) {
          console.error(`Suite not found: ${opts.suiteId}`);
          process.exit(1);
        }

        const initialCount = suite.testCases.length;
        suite.testCases = suite.testCases.filter((tc) => tc.id !== opts.testCaseId);

        if (suite.testCases.length === initialCount) {
          console.error(`Test case not found: ${opts.testCaseId}`);
          process.exit(1);
        }

        suite.updatedAt = new Date().toISOString();
        await saveSuite(suite);
        console.log(`Removed test case: ${opts.testCaseId}`);
        console.log(`Remaining test cases: ${suite.testCases.length}`);
      } catch (error) {
        console.error(`Error: ${(error as Error).message}`);
        process.exit(1);
      }
    });

  return cmd;
}
