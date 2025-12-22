import { Command } from "commander";
import { createBrowserManager } from "../browser/index.js";
import { createAuthManager } from "../browser/auth.js";
import { createWorkbenchPage } from "../browser/workbench.js";
import { createPrompt } from "../prompts/index.js";
import { getSuite, saveSuite } from "../storage/suites.js";
import { nanoid } from "nanoid";
import type { TestCase } from "../types.js";

export function createBrowserCommand(): Command {
  const cmd = new Command("browser").description("Browser automation for Workbench");

  cmd
    .command("login")
    .description("Log in to Anthropic Console (opens browser)")
    .option("--headless", "Run in headless mode")
    .action(async (opts: { headless?: boolean }) => {
      const browserManager = createBrowserManager({ headless: opts.headless ?? false });
      const authManager = createAuthManager(browserManager);

      try {
        const success = await authManager.login();
        if (success) {
          console.log("Login successful. Session saved.");
        } else {
          console.error("Login failed or timed out.");
          process.exit(1);
        }
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("status")
    .description("Check login status")
    .action(async () => {
      const browserManager = createBrowserManager({ headless: true });
      const authManager = createAuthManager(browserManager);

      try {
        await browserManager.launch();
        const status = await authManager.getStatus();

        console.log("Session Status:");
        console.log(`  Session file exists: ${status.sessionExists ? "Yes" : "No"}`);
        console.log(`  Logged in: ${status.loggedIn ? "Yes" : "No"}`);
        if (status.url) {
          console.log(`  Current URL: ${status.url}`);
        }
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("logout")
    .description("Clear saved session")
    .action(async () => {
      const browserManager = createBrowserManager();
      const authManager = createAuthManager(browserManager);
      await authManager.logout();
      console.log("Session cleared.");
    });

  cmd
    .command("generate-prompt")
    .description("Generate a prompt using Claude (requires login)")
    .requiredOption("-d, --description <text>", "Description of the prompt to generate")
    .option("-n, --name <name>", "Name for the saved prompt")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      description: string;
      name?: string;
      json?: boolean;
    }) => {
      const browserManager = createBrowserManager({ headless: false });
      const workbench = createWorkbenchPage(browserManager);

      try {
        await browserManager.launch();

        if (!opts.json) {
          console.log("Navigating to Workbench...");
        }
        await workbench.navigateToWorkbench();

        if (!opts.json) {
          console.log("Generating prompt...");
        }
        const generated = await workbench.generatePrompt(opts.description);

        // Save to local storage
        const prompt = await createPrompt({
          name: opts.name ?? `Generated: ${opts.description.slice(0, 30)}...`,
          systemPrompt: generated.systemPrompt,
          userMessage: generated.userMessage,
          model: "claude-sonnet-4-20250514",
        });

        if (opts.json) {
          console.log(JSON.stringify({ prompt, generated }, null, 2));
        } else {
          console.log("\nGenerated Prompt:");
          console.log(`  ID: ${prompt.id}`);
          console.log(`  Name: ${prompt.name}`);
          console.log(`  Variables: ${generated.variables.join(", ") || "(none)"}`);
          console.log("\nSystem Prompt:");
          console.log(generated.systemPrompt);
          console.log("\nUser Message:");
          console.log(generated.userMessage);
        }
      } catch (error) {
        await browserManager.screenshot("generate-prompt-error");
        console.error(`Error: ${(error as Error).message}`);
        console.error("Screenshot saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("sync-eval")
    .description("Sync test cases to Workbench")
    .requiredOption("-s, --suite-id <id>", "Suite ID to sync")
    .action(async (opts: { suiteId: string }) => {
      const suite = await getSuite(opts.suiteId);
      if (!suite) {
        console.error(`Suite not found: ${opts.suiteId}`);
        process.exit(1);
      }

      const browserManager = createBrowserManager({ headless: false });
      const workbench = createWorkbenchPage(browserManager);

      try {
        await browserManager.launch();

        console.log("Navigating to Workbench...");
        await workbench.navigateToWorkbench();

        console.log("Navigating to Evaluate tab...");
        await workbench.navigateToEvaluate();

        console.log(`Adding ${suite.testCases.length} test cases...`);
        for (const tc of suite.testCases) {
          await workbench.addTestCaseRow(tc.variables);
          console.log(`  Added: ${tc.id}`);
        }

        console.log("Sync complete.");
      } catch (error) {
        await browserManager.screenshot("sync-eval-error");
        console.error(`Error: ${(error as Error).message}`);
        console.error("Screenshot saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("run-eval")
    .description("Run evaluation in Workbench")
    .requiredOption("-s, --suite-id <id>", "Suite ID to run")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      suiteId: string;
      json?: boolean;
    }) => {
      const suite = await getSuite(opts.suiteId);
      if (!suite) {
        console.error(`Suite not found: ${opts.suiteId}`);
        process.exit(1);
      }

      const browserManager = createBrowserManager({ headless: false });
      const workbench = createWorkbenchPage(browserManager);

      try {
        await browserManager.launch();

        if (!opts.json) {
          console.log("Navigating to Workbench...");
        }
        await workbench.navigateToWorkbench();
        await workbench.navigateToEvaluate();

        if (!opts.json) {
          console.log("Running evaluation...");
        }
        const results = await workbench.runEval();

        if (opts.json) {
          console.log(JSON.stringify(results, null, 2));
        } else {
          console.log("\nEvaluation Results:");
          console.log(`  Completed: ${results.completed}/${results.total}`);
          for (const tc of results.testCases) {
            const varSummary = Object.entries(tc.variables)
              .map(([k, v]) => `${k}="${v.slice(0, 20)}..."`)
              .join(", ");
            console.log(`  ${varSummary}`);
            console.log(`    Output: ${tc.output.slice(0, 100)}...`);
            if (tc.score !== undefined) {
              console.log(`    Score: ${tc.score}`);
            }
          }
        }
      } catch (error) {
        await browserManager.screenshot("run-eval-error");
        console.error(`Error: ${(error as Error).message}`);
        console.error("Screenshot saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("export")
    .description("Export evaluation results from Workbench as CSV")
    .option("-o, --output <path>", "Output file path")
    .action(async (opts: {
      output?: string;
    }) => {
      const browserManager = createBrowserManager({ headless: false });
      const workbench = createWorkbenchPage(browserManager);

      try {
        await browserManager.launch();

        console.log("Navigating to Workbench...");
        await workbench.navigateToWorkbench();
        await workbench.navigateToEvaluate();

        console.log("Exporting results...");
        const csv = await workbench.exportResultsCsv();

        if (opts.output) {
          const { writeFile } = await import("fs/promises");
          await writeFile(opts.output, csv, "utf-8");
          console.log(`Exported to: ${opts.output}`);
        } else {
          console.log(csv);
        }
      } catch (error) {
        await browserManager.screenshot("export-error");
        console.error(`Error: ${(error as Error).message}`);
        console.error("Screenshot saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("compare")
    .description("Compare prompt versions in Workbench")
    .requiredOption("-v, --versions <versions>", "Comma-separated version numbers")
    .option("-o, --output <path>", "Output screenshot path")
    .action(async (opts: {
      versions: string;
      output?: string;
    }) => {
      const versions = opts.versions.split(",").map((v) => parseInt(v.trim(), 10));

      const browserManager = createBrowserManager({ headless: false });
      const workbench = createWorkbenchPage(browserManager);

      try {
        await browserManager.launch();

        console.log("Navigating to Workbench...");
        await workbench.navigateToWorkbench();
        await workbench.navigateToEvaluate();

        console.log(`Comparing versions: ${versions.join(", ")}...`);
        const result = await workbench.captureComparison(versions);

        console.log(`Comparison screenshot saved: ${result.screenshot}`);
      } catch (error) {
        await browserManager.screenshot("compare-error");
        console.error(`Error: ${(error as Error).message}`);
        console.error("Screenshot saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("generate-testcases")
    .description("Generate test cases using Workbench")
    .requiredOption("-s, --suite-id <id>", "Suite ID to add test cases to")
    .option("-c, --count <number>", "Number of test cases to generate", "5")
    .option("--json", "Output as JSON")
    .action(async (opts: {
      suiteId: string;
      count: string;
      json?: boolean;
    }) => {
      const suite = await getSuite(opts.suiteId);
      if (!suite) {
        console.error(`Suite not found: ${opts.suiteId}`);
        process.exit(1);
      }

      const browserManager = createBrowserManager({ headless: false });
      const workbench = createWorkbenchPage(browserManager);

      try {
        await browserManager.launch();

        if (!opts.json) {
          console.log("Navigating to Workbench...");
        }
        await workbench.navigateToWorkbench();
        await workbench.navigateToEvaluate();

        const count = parseInt(opts.count, 10);
        if (isNaN(count) || count < 1 || count > 1000) {
          console.error("--count must be a positive integer between 1 and 1000");
          process.exit(1);
        }
        const newTestCases: TestCase[] = [];

        if (!opts.json) {
          console.log(`Generating ${count} test cases...`);
        }

        for (let i = 0; i < count; i++) {
          const row = await workbench.generateTestCase();
          const testCase: TestCase = {
            id: nanoid(8),
            variables: row.variables,
          };
          newTestCases.push(testCase);

          if (!opts.json) {
            console.log(`  Generated ${i + 1}/${count}`);
          }
        }

        // Save to suite
        suite.testCases.push(...newTestCases);
        suite.updatedAt = new Date().toISOString();
        await saveSuite(suite);

        if (opts.json) {
          console.log(JSON.stringify({ added: newTestCases, suite }, null, 2));
        } else {
          console.log(`\nAdded ${newTestCases.length} test cases to suite: ${suite.id}`);
          console.log(`Total test cases: ${suite.testCases.length}`);
        }
      } catch (error) {
        await browserManager.screenshot("generate-testcases-error");
        console.error(`Error: ${(error as Error).message}`);
        console.error("Screenshot saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  cmd
    .command("e2e")
    .description("Run end-to-end smoke test of Workbench automation flow")
    .option("--headless", "Start in headless mode (falls back to headed if login needed)", true)
    .option("-c, --count <number>", "Number of test cases to generate", "1")
    .option("-d, --description <text>", "Prompt description", "A helpful assistant that answers questions concisely")
    .option("-o, --output <path>", "CSV output path", "debug/workbench-e2e.csv")
    .action(async (opts: {
      headless: boolean;
      count: string;
      description: string;
      output: string;
    }) => {
      const { writeFile, mkdir } = await import("fs/promises");
      const { dirname } = await import("path");

      const count = parseInt(opts.count, 10);
      if (isNaN(count) || count < 1 || count > 100) {
        console.error("--count must be a positive integer between 1 and 100");
        process.exit(1);
      }

      let browserManager = createBrowserManager({ headless: opts.headless });
      let workbench = createWorkbenchPage(browserManager);

      try {
        console.log("Starting E2E smoke test...");
        console.log(`  Headless: ${opts.headless}`);
        console.log(`  Test cases: ${count}`);
        console.log(`  Output: ${opts.output}`);

        // Step 1: Launch browser and check login status
        console.log("\n[1/6] Checking login status...");
        await browserManager.launch();
        const authManager = createAuthManager(browserManager);
        const status = await authManager.getStatus();

        // Step 2: Handle session relaunch if not logged in
        if (!status.loggedIn) {
          console.log("  Session invalid, switching to headed mode for login...");
          await browserManager.close();

          browserManager = createBrowserManager({ headless: false });
          workbench = createWorkbenchPage(browserManager);

          const loginAuthManager = createAuthManager(browserManager);
          const loginSuccess = await loginAuthManager.login();
          if (!loginSuccess) {
            await browserManager.screenshot("e2e-login-failed");
            console.error("Login failed or timed out. Screenshot saved.");
            process.exit(1);
          }
          console.log("  Login successful, continuing...");
        } else {
          console.log("  Session valid, continuing...");
        }

        // Step 3: Navigate to Workbench
        console.log("\n[2/6] Navigating to Workbench...");
        await workbench.navigateToWorkbench();

        // Check for Cloudflare challenge or login redirect (bot detection)
        let currentPage = browserManager.getPage();
        if (currentPage) {
          const pageContent = await currentPage.content();
          const currentUrl = currentPage.url();
          const isCloudflareChallenge = pageContent.includes("Verify you are human") ||
            pageContent.includes("cloudflare") ||
            pageContent.includes("Just a moment");
          const isLoginRedirect = currentUrl.includes("/login");

          if ((isCloudflareChallenge || isLoginRedirect) && opts.headless) {
            console.log("  Bot detection or auth issue, switching to headed mode for login...");
            await browserManager.close();

            browserManager = createBrowserManager({ headless: false });
            workbench = createWorkbenchPage(browserManager);

            // Do full login flow in headed mode
            const cfAuthManager = createAuthManager(browserManager);
            const loginSuccess = await cfAuthManager.login();
            if (!loginSuccess) {
              await browserManager.screenshot("e2e-cloudflare-login-failed");
              console.error("Login failed after Cloudflare challenge. Screenshot saved.");
              process.exit(1);
            }
            console.log("  Login successful after headed mode switch...");

            // Navigate to workbench after login
            await workbench.navigateToWorkbench();
          }
        }

        await workbench.navigateToEvaluate();

        // Step 4: Generate prompt
        console.log("\n[3/6] Generating prompt...");
        const generated = await workbench.generatePrompt(opts.description);

        // Assertion: prompt fields are non-empty
        if (!generated.systemPrompt || generated.systemPrompt.trim() === "") {
          throw new Error("Assertion failed: systemPrompt is empty");
        }
        if (!generated.userMessage || generated.userMessage.trim() === "") {
          throw new Error("Assertion failed: userMessage is empty");
        }
        console.log("  System prompt: " + generated.systemPrompt.slice(0, 50) + "...");
        console.log("  User message: " + generated.userMessage.slice(0, 50) + "...");

        // Step 5: Generate test cases
        console.log(`\n[4/6] Generating ${count} test case(s)...`);
        for (let i = 0; i < count; i++) {
          await workbench.generateTestCase();
          console.log(`  Generated ${i + 1}/${count}`);
        }

        // Step 6: Run evaluation
        console.log("\n[5/6] Running evaluation...");
        const results = await workbench.runEval();

        // Assertion: at least one completed
        if (results.completed < 1) {
          throw new Error(`Assertion failed: expected completed >= 1, got ${results.completed}`);
        }
        console.log(`  Completed: ${results.completed}/${results.total}`);

        // Step 7: Export CSV
        console.log("\n[6/6] Exporting results...");
        const csv = await workbench.exportResultsCsv();

        // Assertion: CSV is non-empty
        if (!csv || csv.trim() === "") {
          throw new Error("Assertion failed: exported CSV is empty");
        }

        // Write CSV to output path
        await mkdir(dirname(opts.output), { recursive: true });
        await writeFile(opts.output, csv, "utf-8");
        console.log(`  Exported to: ${opts.output}`);
        console.log(`  CSV size: ${csv.length} bytes`);

        // Save session cookies for future runs
        await browserManager.saveSession();

        // Success summary
        console.log("\n✓ E2E smoke test passed!");
        console.log(`  Prompt generated: ✓`);
        console.log(`  Test cases: ${count}`);
        console.log(`  Eval completed: ${results.completed}/${results.total}`);
        console.log(`  CSV exported: ${opts.output}`);
        console.log(`  Session saved: ✓`);

      } catch (error) {
        await browserManager.screenshot("e2e-error");
        console.error(`\n✗ E2E smoke test failed: ${(error as Error).message}`);
        console.error("Debug artifacts saved to debug/");
        process.exit(1);
      } finally {
        await browserManager.close();
      }
    });

  return cmd;
}
