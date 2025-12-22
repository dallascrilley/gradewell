import type { Page } from "puppeteer";
import type { BrowserManager } from "./index.js";
import { SELECTORS, TIMEOUTS, XPATH } from "./selectors.js";

export interface GeneratedPrompt {
  systemPrompt: string;
  userMessage: string;
  variables: string[];
}

export interface TestCaseRow {
  variables: Record<string, string>;
  output?: string;
  score?: number;
}

export interface EvalRunResult {
  testCases: Array<{
    variables: Record<string, string>;
    output: string;
    score?: number;
  }>;
  completed: number;
  total: number;
}

/**
 * Page Object for Workbench interactions.
 */
export class WorkbenchPage {
  private page: Page | null = null;

  constructor(private browserManager: BrowserManager) {}

  /**
   * Get the current page, launching browser if needed.
   */
  private async getPage(): Promise<Page> {
    if (!this.page) {
      this.page = await this.browserManager.launch();
    }
    return this.page;
  }

  /**
   * Navigate to the Workbench.
   */
  async navigateToWorkbench(): Promise<void> {
    const page = await this.getPage();
    await page.goto("https://console.anthropic.com/workbench", {
      waitUntil: "networkidle0",
    });

    // Wait for the page spinner to disappear (React hydration)
    await this.waitForPageLoad();
  }

  /**
   * Wait for the page to fully load (spinner to disappear and stay gone).
   */
  private async waitForPageLoad(): Promise<void> {
    const page = await this.getPage();

    // Wait for spinner to disappear and STAY gone for 2 seconds
    // This handles React hydration where spinners may briefly disappear then reappear
    await page.waitForFunction(
      () => {
        // Check for various spinner indicators
        const hasSpinner = () => {
          const roleStatus = document.querySelector('[role="status"]');
          const animateSpin = document.querySelector('.animate-spin');
          const ariaBusy = document.querySelector('[aria-busy="true"]');
          return roleStatus || animateSpin || ariaBusy;
        };

        // If spinner exists, we're not done
        if (hasSpinner()) return false;

        // Store check time on window to track stability
        const win = window as unknown as { __loadCheckTime?: number };
        if (!win.__loadCheckTime) {
          win.__loadCheckTime = Date.now();
          return false; // First check, wait more
        }

        // Spinner must stay gone for at least 1.5 seconds
        if (Date.now() - win.__loadCheckTime < 1500) {
          // Check again - if spinner appeared, reset timer
          if (hasSpinner()) {
            win.__loadCheckTime = undefined;
            return false;
          }
          return false; // Still waiting for stable period
        }

        // Clean up and signal done
        win.__loadCheckTime = undefined;
        return true;
      },
      { timeout: TIMEOUTS.veryLong, polling: 200 }
    ).catch(() => {
      // Timeout is acceptable - page might already be loaded or stuck
    });

    // Additional delay for any final rendering
    await page.evaluate(() => new Promise((r) => setTimeout(r, 500)));
  }

  /**
   * Navigate to the Evaluate tab.
   */
  async navigateToEvaluate(): Promise<void> {
    const page = await this.getPage();

    // Ensure page is fully loaded before interacting
    await this.waitForPageLoad();

    // Wait for the evaluate tab to be visible
    await page.waitForSelector(SELECTORS.evaluateTab, {
      timeout: TIMEOUTS.medium,
    });

    await page.click(SELECTORS.evaluateTab);

    // Wait for evaluate section content to appear
    await page.waitForFunction(
      () => document.body.textContent?.includes("Test case") ||
            document.body.textContent?.includes("Variable") ||
            document.querySelector('[data-testid="evaluate-section"]'),
      { timeout: TIMEOUTS.medium }
    ).catch(() => {
      // May already be on evaluate tab
    });
  }

  /**
   * Generate a prompt using Claude.
   */
  async generatePrompt(description: string): Promise<GeneratedPrompt> {
    const page = await this.getPage();

    // Click generate prompt button
    await page.waitForSelector(SELECTORS.generatePromptButton, {
      timeout: TIMEOUTS.medium,
    });
    await page.click(SELECTORS.generatePromptButton);

    // Wait for modal
    await page.waitForSelector(SELECTORS.generatePromptModal, {
      timeout: TIMEOUTS.medium,
    });

    // Enter description
    await page.type(SELECTORS.generatePromptInput, description);

    // Submit
    await page.click(SELECTORS.generatePromptSubmit);

    // Wait for generation to complete
    await page.waitForFunction(
      (selector: string) => {
        const loading = document.querySelector(selector);
        return !loading;
      },
      { timeout: TIMEOUTS.veryLong },
      SELECTORS.loadingIndicator
    );

    // Extract the generated prompt
    const systemPrompt = await this.getTextContent(SELECTORS.systemPromptInput);
    const userMessage = await this.getTextContent(SELECTORS.userMessageInput);

    // Extract variables ({{variable}} syntax)
    const variablePattern = /\{\{(\w+)\}\}/g;
    const allText = systemPrompt + " " + userMessage;
    const variables: string[] = [];
    let match;
    while ((match = variablePattern.exec(allText)) !== null) {
      const varName = match[1];
      if (varName && !variables.includes(varName)) {
        variables.push(varName);
      }
    }

    return { systemPrompt, userMessage, variables };
  }

  /**
   * Set the system prompt.
   */
  async setSystemPrompt(text: string): Promise<void> {
    const page = await this.getPage();
    await page.click(SELECTORS.systemPromptInput, { clickCount: 3 });
    await page.type(SELECTORS.systemPromptInput, text);
  }

  /**
   * Set the user message.
   */
  async setUserMessage(text: string): Promise<void> {
    const page = await this.getPage();
    await page.click(SELECTORS.userMessageInput, { clickCount: 3 });
    await page.type(SELECTORS.userMessageInput, text);
  }

  /**
   * Add a test case row.
   */
  async addTestCaseRow(variables: Record<string, string>): Promise<void> {
    const page = await this.getPage();

    // Click add row
    await page.click(SELECTORS.addRowButton);

    // Find the newest row
    const rows = await page.$$(SELECTORS.testCaseRow);
    const newRow = rows[rows.length - 1];

    if (!newRow) {
      throw new Error("Failed to add test case row");
    }

    // Fill in variables
    for (const [varName, value] of Object.entries(variables)) {
      const input = await newRow.$(SELECTORS.variableCell(varName));
      if (input) {
        await input.click({ clickCount: 3 });
        await input.type(value);
      }
    }
  }

  /**
   * Generate a test case using Claude.
   */
  async generateTestCase(): Promise<TestCaseRow> {
    const page = await this.getPage();

    await page.click(SELECTORS.generateTestCaseButton);

    // Wait for generation
    await page.waitForFunction(
      (selector: string) => {
        const loading = document.querySelector(selector);
        return !loading;
      },
      { timeout: TIMEOUTS.long },
      SELECTORS.loadingIndicator
    );

    // Get the newest row's data
    const rows = await page.$$(SELECTORS.testCaseRow);
    const newRow = rows[rows.length - 1];

    if (!newRow) {
      throw new Error("Failed to generate test case");
    }

    // Extract variables from the row
    const inputs = await newRow.$$(SELECTORS.variableInput);
    const variables: Record<string, string> = {};

    for (const input of inputs) {
      const varName = await input.evaluate((el) => (el as HTMLInputElement).dataset["variable"] ?? "");
      const value = await input.evaluate((el) => (el as HTMLInputElement).value);
      if (varName) {
        variables[varName] = value;
      }
    }

    return { variables };
  }

  /**
   * Run the evaluation for all test cases.
   */
  async runEval(): Promise<EvalRunResult> {
    const page = await this.getPage();

    // First, count existing test case rows
    const rows = await page.$$(SELECTORS.testCaseRow);
    const rowCount = rows.length;

    if (rowCount === 0) {
      // No test cases to run, return early
      return { testCases: [], completed: 0, total: 0 };
    }

    // Click run all button
    const runAllBtn = await page.$(SELECTORS.runAllButton);
    const runBtn = await page.$(SELECTORS.runButton);
    const buttonToClick = runAllBtn ?? runBtn;
    if (!buttonToClick) {
      throw new Error("No run button found on page");
    }
    await buttonToClick.click();

    // Wait for evaluation to complete - look for loading indicator to disappear
    // or wait a fixed time if no progress indicator exists
    await page.waitForFunction(
      () => {
        // Check if any loading indicators are present
        const loading = document.querySelector('[role="status"], .animate-spin, [aria-busy="true"]');
        return !loading;
      },
      { timeout: TIMEOUTS.veryLong * 2 }
    ).catch(() => {
      // Timeout is okay - evaluation might have completed quickly
    });

    // Additional wait for the output to appear
    await page.evaluate(() => new Promise((r) => setTimeout(r, 2000)));

    // Collect results from rows - simplified to just count rows with content
    const testCases: EvalRunResult["testCases"] = [];

    for (const row of rows) {
      // Get text content from all cells in the row
      const rowText = await row.evaluate((el) => el.textContent ?? "");

      // Consider a row "completed" if it has substantial content
      const hasOutput = rowText.length > 50;

      testCases.push({
        variables: {},
        output: hasOutput ? rowText.slice(0, 200) : "",
        score: undefined
      });
    }

    const completed = testCases.filter((tc) => tc.output.length > 0).length;

    return {
      testCases,
      completed,
      total: rowCount,
    };
  }

  /**
   * Export results as CSV.
   * Note: The workbench triggers a browser download, so we verify the button
   * exists and can be clicked, then return a confirmation string.
   */
  async exportResultsCsv(): Promise<string> {
    const page = await this.getPage();

    // Find "Export to CSV" button using XPath (no data-testid available)
    const exportXPath = XPATH.buttonByText("Export to CSV");
    await page.waitForSelector(`::-p-xpath(${exportXPath})`, {
      timeout: TIMEOUTS.medium,
    });

    // Click the export button - this triggers a browser download
    await page.click(`::-p-xpath(${exportXPath})`);

    // Wait a moment for the download to trigger
    await page.evaluate(() => new Promise((r) => setTimeout(r, 1000)));

    // Try to extract CSV content from any modal that might appear
    const csv = await page.evaluate(() => {
      // Check if there's a modal with CSV content
      const modal = document.querySelector('[role="dialog"]');
      if (modal) {
        const pre = modal.querySelector("pre");
        if (pre) return pre.textContent ?? "";
        const textarea = modal.querySelector("textarea");
        if (textarea) return (textarea as HTMLTextAreaElement).value;
      }
      // Return confirmation that export was triggered
      return "export_triggered";
    });

    return csv || "export_triggered";
  }

  /**
   * Compare results across versions.
   */
  async captureComparison(versions: number[]): Promise<{
    versions: number[];
    screenshot: string;
  }> {
    const page = await this.getPage();

    // Click compare button
    await page.click(SELECTORS.compareButton);

    // Select versions
    for (const version of versions) {
      const checkbox = await page.$(SELECTORS.versionCheckbox(version));
      if (checkbox) {
        await checkbox.click();
      }
    }

    // Wait for comparison view
    await page.waitForSelector(SELECTORS.comparisonView, {
      timeout: TIMEOUTS.medium,
    });

    // Take screenshot
    const screenshotPath = await this.browserManager.screenshot(`comparison-v${versions.join("-")}`);

    return { versions, screenshot: screenshotPath };
  }

  /**
   * Grade a test case output.
   */
  async gradeTestCase(rowIndex: number, score: number): Promise<void> {
    const page = await this.getPage();

    const rows = await page.$$(SELECTORS.testCaseRow);
    const row = rows[rowIndex];

    if (!row) {
      throw new Error(`Test case row ${rowIndex} not found`);
    }

    const gradeSelector = await row.$(SELECTORS.gradeSelector);
    if (gradeSelector) {
      await gradeSelector.select(score.toString());
    }
  }

  /**
   * Get text content from an element.
   */
  private async getTextContent(selector: string): Promise<string> {
    const page = await this.getPage();
    const element = await page.$(selector);
    if (!element) return "";

    const tagName = await element.evaluate((el) => el.tagName.toLowerCase());
    if (tagName === "input" || tagName === "textarea") {
      return element.evaluate((el) => (el as HTMLInputElement).value);
    }
    return element.evaluate((el) => el.textContent ?? "");
  }

  /**
   * Wait for loading to complete.
   */
  async waitForLoading(): Promise<void> {
    const page = await this.getPage();
    await page.waitForFunction(
      (selector: string) => !document.querySelector(selector),
      { timeout: TIMEOUTS.long },
      SELECTORS.loadingIndicator
    );
  }
}

/**
 * Create a WorkbenchPage instance.
 */
export function createWorkbenchPage(browserManager: BrowserManager): WorkbenchPage {
  return new WorkbenchPage(browserManager);
}
