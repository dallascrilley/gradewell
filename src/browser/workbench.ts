import type { Page } from "puppeteer";
import type { BrowserManager } from "./index.js";
import { SELECTORS, TIMEOUTS } from "./selectors.js";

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
  }

  /**
   * Navigate to the Evaluate tab.
   */
  async navigateToEvaluate(): Promise<void> {
    const page = await this.getPage();
    await page.click(SELECTORS.evaluateTab);
    await page.waitForSelector(SELECTORS.evaluateSection, {
      timeout: TIMEOUTS.medium,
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

    // Click run all (prefer runAll, fall back to run)
    const runAllBtn = await page.$(SELECTORS.runAllButton);
    const runBtn = await page.$(SELECTORS.runButton);
    const buttonToClick = runAllBtn ?? runBtn;
    if (!buttonToClick) {
      throw new Error("No run button found on page");
    }
    await buttonToClick.click();

    // Wait for completion
    await page.waitForFunction(
      (selector: string) => {
        const progress = document.querySelector(selector);
        return !progress || progress.getAttribute("value") === progress.getAttribute("max");
      },
      { timeout: TIMEOUTS.veryLong * 2 },
      SELECTORS.progressBar
    );

    // Collect results
    const rows = await page.$$(SELECTORS.testCaseRow);
    const testCases: EvalRunResult["testCases"] = [];

    for (const row of rows) {
      // Get variables
      const inputs = await row.$$(SELECTORS.variableInput);
      const variables: Record<string, string> = {};
      for (const input of inputs) {
        const varName = await input.evaluate((el) => (el as HTMLInputElement).dataset["variable"] ?? "");
        const value = await input.evaluate((el) => (el as HTMLInputElement).value);
        if (varName) {
          variables[varName] = value;
        }
      }

      // Get output
      const outputCell = await row.$(SELECTORS.outputCell);
      const output = outputCell
        ? await outputCell.evaluate((el) => el.textContent ?? "")
        : "";

      // Get score if available
      const scoreCell = await row.$(SELECTORS.scoreCell);
      const scoreText = scoreCell
        ? await scoreCell.evaluate((el) => el.textContent ?? "")
        : "";
      const score = scoreText ? parseInt(scoreText, 10) : undefined;

      testCases.push({ variables, output, score });
    }

    return {
      testCases,
      completed: testCases.length,
      total: rows.length,
    };
  }

  /**
   * Export results as CSV.
   */
  async exportResultsCsv(): Promise<string> {
    const page = await this.getPage();

    // Click export
    await page.click(SELECTORS.exportButton);

    // Wait for download link
    await page.waitForSelector(SELECTORS.downloadCsvButton, {
      timeout: TIMEOUTS.medium,
    });

    // Get download URL or trigger download
    const downloadUrl = await page.$eval(
      SELECTORS.downloadCsvButton,
      (el) => (el as HTMLAnchorElement).href
    );

    // Fetch the CSV content
    const response = await page.evaluate(async (url: string) => {
      const res = await fetch(url);
      return res.text();
    }, downloadUrl);

    return response;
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
