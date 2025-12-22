import type { Page } from "puppeteer";
import type { BrowserManager } from "./index.js";
import { SELECTORS, TIMEOUTS, XPATH } from "./selectors.js";
import { selectFirstNonEmptyValue, waitForCondition } from "./utils.js";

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

    // Wait for page to be interactive (no loading spinners, key elements stable)
    await page.waitForFunction(
      () => {
        // Check no loading indicators are present
        const noSpinners = !document.querySelector('[data-loading="true"], .loading, [aria-busy="true"]');
        // Check tab bar is fully rendered
        const tabBar = document.querySelector('[role="tablist"]');
        return noSpinners && tabBar;
      },
      { polling: 100, timeout: 5000 }
    ).catch(() => {
      // Timeout acceptable - page might be ready without these indicators
    });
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

    // Click generate prompt button - try CSS selector first, then XPath fallback
    try {
      await page.waitForSelector(SELECTORS.generatePromptButton, {
        timeout: TIMEOUTS.short,
      });
      await page.click(SELECTORS.generatePromptButton);
    } catch {
      // Fallback to XPath for button text
      const generateXPath = XPATH.buttonByText("Generate Prompt");
      await page.waitForSelector(`::-p-xpath(${generateXPath})`, {
        timeout: TIMEOUTS.medium,
      });
      await page.click(`::-p-xpath(${generateXPath})`)
    }

    // Wait for modal
    await page.waitForSelector(SELECTORS.generatePromptModal, {
      timeout: TIMEOUTS.medium,
    });

    // Enter description - find textarea in dialog
    try {
      await page.waitForSelector(SELECTORS.generatePromptInput, { timeout: TIMEOUTS.short });
      await page.type(SELECTORS.generatePromptInput, description);
    } catch {
      // Fallback to any textarea in dialog
      const textareaXPath = '//div[@role="dialog"]//textarea';
      await page.waitForSelector(`::-p-xpath(${textareaXPath})`, { timeout: TIMEOUTS.medium });
      await page.type(`::-p-xpath(${textareaXPath})`, description);
    }

    // Submit - click the Generate button in the dialog
    await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      if (!dialog) throw new Error("Dialog not found");
      const buttons = Array.from(dialog.querySelectorAll('button'));
      const generateBtn = buttons.find(btn => btn.textContent?.trim() === 'Generate');
      if (!generateBtn) throw new Error("Generate button not found in dialog");
      generateBtn.click();
    });

    // Pseudocode:
    // - wait for Continue to be enabled
    // - click Continue
    // - wait for modal close
    // - wait for prompt fields to populate
    // Wait for generation to complete (Continue button enabled)
    await waitForCondition(
      () => page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        if (!dialog) return false;
        const buttons = Array.from(dialog.querySelectorAll('button'));
        const continueBtn = buttons.find(btn => btn.textContent?.trim() === 'Continue');
        if (!continueBtn) return false;
        return !(continueBtn as HTMLButtonElement).disabled;
      }),
      {
        timeoutMs: TIMEOUTS.generation,
        intervalMs: 100,
        description: "prompt generation to complete",
      }
    );

    // Click Continue button in dialog
    await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      if (!dialog) throw new Error('Dialog not found');
      const buttons = Array.from(dialog.querySelectorAll('button'));
      const continueBtn = buttons.find(btn => btn.textContent?.trim() === 'Continue');
      if (!continueBtn) throw new Error('Continue button not found');
      (continueBtn as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    // Wait for modal to close (longer timeout)
    await waitForCondition(
      () => page.evaluate(
        (selector: string) => !document.querySelector(selector),
        SELECTORS.generatePromptModal
      ),
      {
        timeoutMs: TIMEOUTS.long,
        intervalMs: 200,
        description: "prompt modal to close",
      }
    );

    // Wait for prompt fields to populate
    const promptValues = await waitForCondition<{ systemPrompt: string; userMessage: string }>(async () => {
      const systemPrompt = await this.getTextContent(SELECTORS.systemPromptInput);
      const userMessage = await this.getTextContent(SELECTORS.userMessageInput);
      if (systemPrompt.trim() || userMessage.trim()) {
        return { systemPrompt, userMessage };
      }
      return false;
    }, {
      timeoutMs: TIMEOUTS.generation,
      intervalMs: 100,
      description: "generated prompt fields to populate",
    });

    // Extract the generated prompt
    const { systemPrompt, userMessage } = promptValues;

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

    try {
      await page.waitForSelector(SELECTORS.generateTestCaseButton, { timeout: TIMEOUTS.short });
      await page.click(SELECTORS.generateTestCaseButton);
    } catch {
      const generateXPath = XPATH.generateTestCaseButton;
      await page.waitForSelector(`::-p-xpath(${generateXPath})`, { timeout: TIMEOUTS.medium });
      await page.click(`::-p-xpath(${generateXPath})`);
    }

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

    // Wait for output cells to have content (not just row existence)
    await page.waitForFunction(
      () => {
        const rows = document.querySelectorAll('tr[data-testid="test-case-row"], table tbody tr');
        if (rows.length === 0) return false;
        // Check if at least one row has output content
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          if (!row) continue;
          const cells = row.querySelectorAll('td');
          for (let j = 0; j < cells.length; j++) {
            const cell = cells[j];
            if (!cell) continue;
            if ((cell.textContent?.length ?? 0) > 20) return true;
          }
        }
        return false;
      },
      { polling: 100, timeout: 10000 }
    ).catch(() => {
      // Timeout acceptable - output might be minimal or evaluation fast
    });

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
   * Extracts table data directly from the DOM and formats as CSV.
   */
  async exportResultsCsv(): Promise<string> {
    const page = await this.getPage();

    // Extract data directly from the evaluate table
    const csvData = await page.evaluate(() => {
      const rows: string[][] = [];

      // Get all table rows (tbody tr)
      const tableRows = document.querySelectorAll("table tbody tr");
      if (tableRows.length === 0) {
        return null;
      }

      // Extract data from each row
      tableRows.forEach((row) => {
        const rowData: string[] = [];
        const cells = row.querySelectorAll("td");

        cells.forEach((cell) => {
          // Get text content, handling nested elements
          const input = cell.querySelector("input, textarea");
          if (input) {
            rowData.push((input as HTMLInputElement).value || "");
          } else {
            // Get visible text content
            rowData.push(cell.textContent?.trim() || "");
          }
        });

        if (rowData.length > 0) {
          rows.push(rowData);
        }
      });

      if (rows.length === 0) {
        return null;
      }

      // Build CSV string - use simple string processing
      const csvLines: string[] = [];
      for (const row of rows) {
        const escapedCells: string[] = [];
        for (const cell of row) {
          if (cell.includes(",") || cell.includes('"') || cell.includes("\n")) {
            escapedCells.push('"' + cell.replace(/"/g, '""') + '"');
          } else {
            escapedCells.push(cell);
          }
        }
        csvLines.push(escapedCells.join(","));
      }
      return csvLines.join("\n");
    });

    if (csvData) {
      return csvData;
    }

    // Fallback: click the export button and wait
    const exportXPath = XPATH.buttonByText("Export to CSV");
    try {
      await page.waitForSelector(`::-p-xpath(${exportXPath})`, {
        timeout: TIMEOUTS.short,
      });
      await page.click(`::-p-xpath(${exportXPath})`);

      // Brief wait for download to trigger - downloads happen asynchronously
      // Note: No reliable way to detect download completion in Puppeteer without CDP
      await new Promise((r) => setTimeout(r, 500));
    } catch {
      // Ignore click errors
    }

    return "export_triggered";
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
   * Create a new blank prompt (clicks "New Prompt" button).
   * This creates a fresh prompt workspace where "Generate Prompt" is available.
   */
  async createNewPrompt(): Promise<void> {
    const page = await this.getPage();

    // Try to click new prompt button - if not found, assume we're on a fresh prompt
    try {
      await page.waitForSelector(SELECTORS.newPromptButton, { timeout: TIMEOUTS.short });
      await page.click(SELECTORS.newPromptButton);
      await this.waitForPageLoad();
    } catch {
      // Button not found - likely already on a fresh "Untitled" prompt
      // This is fine, continue without creating new
    }
  }

  /**
   * Create a new version of the current prompt.
   * Returns the new version number, or null if versioning is unavailable.
   */
  async createPromptVersion(): Promise<number | null> {
    const page = await this.getPage();

    // Get current version first
    const currentVersion = await this.getCurrentVersion();

    // Try to click create version button with multiple fallbacks
    let versionButtonClicked = false;

    try {
      await page.waitForSelector(SELECTORS.createVersionButton, { timeout: TIMEOUTS.short });
      await page.click(SELECTORS.createVersionButton);
      versionButtonClicked = true;
    } catch {
      // Fallback to XPath
      const createVersionXPath = XPATH.createVersionButton;
      try {
        await page.waitForSelector(`::-p-xpath(${createVersionXPath})`, { timeout: TIMEOUTS.medium });
        await page.click(`::-p-xpath(${createVersionXPath})`);
        versionButtonClicked = true;
      } catch {
        // Try looking for "Save as new version" or similar text
        const saveAsNewXPath = XPATH.buttonContainingText("version");
        try {
          await page.waitForSelector(`::-p-xpath(${saveAsNewXPath})`, { timeout: TIMEOUTS.short });
          await page.click(`::-p-xpath(${saveAsNewXPath})`);
          versionButtonClicked = true;
        } catch {
          // All fallbacks failed - versioning unavailable
          console.warn('Could not find create version button - versioning unavailable');
          return null;
        }
      }
    }

    if (!versionButtonClicked) {
      return null;
    }

    // Wait for version to be created
    await this.waitForPageLoad();

    // Return new version number
    return currentVersion + 1;
  }

  /**
   * Get the current prompt version number.
   */
  async getCurrentVersion(): Promise<number> {
    const page = await this.getPage();

    try {
      const versionText = await page.evaluate(() => {
        // Look for version indicator in various places
        const versionEl = document.querySelector('[data-testid="current-version"]')
          || document.querySelector('.version-label')
          || document.querySelector('[aria-label*="version"]');

        if (versionEl) {
          const text = versionEl.textContent || '';
          const match = text.match(/(\d+)/);
          return match?.[1] ? parseInt(match[1], 10) : 1;
        }

        // Also check for version in URL or page title
        const url = window.location.href;
        const urlMatch = url.match(/version[=\/](\d+)/i);
        if (urlMatch?.[1]) return parseInt(urlMatch[1], 10);

        return 1;
      });

      return versionText;
    } catch {
      return 1;
    }
  }

  /**
   * Modify the system prompt by appending or replacing text.
   * @param modification Text to append or new text if replace=true
   * @param replace If true, replace entire prompt. If false, append.
   */
  async modifySystemPrompt(modification: string, replace: boolean = false): Promise<void> {
    const page = await this.getPage();

    await page.waitForSelector(SELECTORS.systemPromptInput, { timeout: TIMEOUTS.medium });

    if (replace) {
      // Triple-click to select all, then type
      await page.click(SELECTORS.systemPromptInput, { clickCount: 3 });
      await page.type(SELECTORS.systemPromptInput, modification);
    } else {
      // Focus and move to end, then append
      await page.focus(SELECTORS.systemPromptInput);
      // Move to end of textarea
      await page.keyboard.down('Meta'); // Use Meta for Mac
      await page.keyboard.press('End');
      await page.keyboard.up('Meta');
      // Also try Control for cross-platform
      await page.keyboard.down('Control');
      await page.keyboard.press('End');
      await page.keyboard.up('Control');
      // Type the modification
      await page.type(SELECTORS.systemPromptInput, '\n' + modification);
    }
  }

  /**
   * Select a specific prompt version.
   */
  async selectVersion(version: number): Promise<void> {
    const page = await this.getPage();

    // Click version dropdown
    try {
      await page.waitForSelector(SELECTORS.versionDropdown, { timeout: TIMEOUTS.short });
      await page.click(SELECTORS.versionDropdown);
    } catch {
      // Fallback to XPath
      const dropdownXPath = XPATH.versionDropdownTrigger;
      await page.waitForSelector(`::-p-xpath(${dropdownXPath})`, { timeout: TIMEOUTS.medium });
      await page.click(`::-p-xpath(${dropdownXPath})`);
    }

    // Wait for dropdown menu to be visible
    await page.waitForFunction(
      () => {
        const menu = document.querySelector('[role="menu"], [data-radix-menu-content], .dropdown-menu');
        if (!menu) return false;
        const style = getComputedStyle(menu);
        return style.visibility !== 'hidden' && style.display !== 'none';
      },
      { polling: 100, timeout: 2000 }
    ).catch(() => {
      // Dropdown might use different selectors - continue anyway
    });

    // Select the version
    const versionItemSelector = SELECTORS.versionMenuItem(version);
    try {
      await page.waitForSelector(versionItemSelector, { timeout: TIMEOUTS.short });
      await page.click(versionItemSelector);
    } catch {
      // Fallback: look for version number in dropdown items
      const versionXPath = `//div[contains(@class, "menu") or @role="menu"]//button[contains(text(), "${version}") or contains(text(), "Version ${version}")]`;
      await page.waitForSelector(`::-p-xpath(${versionXPath})`, { timeout: TIMEOUTS.short });
      await page.click(`::-p-xpath(${versionXPath})`);
    }

    await this.waitForPageLoad();
  }

  /**
   * Enhanced comparison capture that handles version selection workflow.
   */
  async captureVersionComparison(version1: number, version2: number): Promise<{
    screenshot: string;
    version1Output: string;
    version2Output: string;
  }> {
    const page = await this.getPage();

    // Click compare button to open comparison mode
    const compareButtonXPath = XPATH.buttonByText("Compare");

    try {
      await page.waitForSelector(SELECTORS.compareButton, { timeout: TIMEOUTS.short });
      await page.click(SELECTORS.compareButton);
    } catch {
      try {
        await page.waitForSelector(`::-p-xpath(${compareButtonXPath})`, { timeout: TIMEOUTS.medium });
        await page.click(`::-p-xpath(${compareButtonXPath})`);
      } catch {
        // Comparison might not be available - return placeholder
        const screenshotPath = await this.browserManager.screenshot(`comparison-unavailable`);
        return {
          screenshot: screenshotPath,
          version1Output: "Comparison not available",
          version2Output: "Comparison not available",
        };
      }
    }

    // Wait for comparison modal/view
    await this.waitForPageLoad();

    // Select versions to compare
    try {
      const checkbox1 = await page.$(SELECTORS.versionCheckbox(version1));
      const checkbox2 = await page.$(SELECTORS.versionCheckbox(version2));

      if (checkbox1) await checkbox1.click();
      // Brief pause for click to register
      await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
      if (checkbox2) await checkbox2.click();

      // Wait for comparison to render
      await page.waitForSelector(SELECTORS.comparisonView, { timeout: TIMEOUTS.medium }).catch(() => {});
    } catch {
      // Version selection might work differently
    }

    // Wait for comparison content to render
    await page.waitForFunction(
      () => {
        const comparisonView = document.querySelector('[data-testid="comparison-view"], .comparison-container');
        if (!comparisonView) return false;
        // Check if content has loaded (not just container)
        return comparisonView.textContent && comparisonView.textContent.length > 50;
      },
      { polling: 100, timeout: 5000 }
    ).catch(() => {
      // Comparison might not render - continue to screenshot anyway
    });

    // Take screenshot
    const screenshotPath = await this.browserManager.screenshot(`comparison-v${version1}-v${version2}`);

    // Extract outputs from comparison panes
    const outputs = await page.evaluate((v1: number, v2: number) => {
      // Try to find comparison panes
      const pane1 = document.querySelector(`[data-testid="comparison-pane-${v1}"]`)
        || document.querySelector(`[data-version="${v1}"]`);
      const pane2 = document.querySelector(`[data-testid="comparison-pane-${v2}"]`)
        || document.querySelector(`[data-version="${v2}"]`);

      return {
        v1Output: pane1?.textContent?.slice(0, 500) || 'Output not captured',
        v2Output: pane2?.textContent?.slice(0, 500) || 'Output not captured'
      };
    }, version1, version2);

    return {
      screenshot: screenshotPath,
      version1Output: outputs.v1Output,
      version2Output: outputs.v2Output
    };
  }

  /**
   * Get text content from an element.
   */
  private async getTextContent(selector: string): Promise<string> {
    const page = await this.getPage();
    const values = await page.evaluate((selectorText: string) => {
      const nodes = Array.from(document.querySelectorAll(selectorText));
      return nodes.map((node) => {
        if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
          return node.value;
        }
        return node.textContent ?? "";
      });
    }, selector);

    return selectFirstNonEmptyValue(values);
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
