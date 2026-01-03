import type { Page } from "puppeteer";
import type { BrowserManager } from "./index.js";

/**
 * Retry an action with exponential backoff.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    baseDelayMs?: number;
    onRetry?: (attempt: number, error: Error) => void;
  } = {}
): Promise<T> {
  const { maxRetries = 3, baseDelayMs = 1000, onRetry } = options;
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        if (onRetry) {
          onRetry(attempt + 1, lastError);
        }
        await sleep(delay);
      }
    }
  }

  throw lastError ?? new Error("Retry failed with unknown error");
}

/**
 * Wait for an element with retry.
 */
export async function waitForElement(
  page: Page,
  selector: string,
  options: {
    timeout?: number;
    visible?: boolean;
  } = {}
): Promise<void> {
  const { timeout = 30000, visible = true } = options;

  await page.waitForSelector(selector, {
    timeout,
    visible,
  });
}

/**
 * Click with retry on failure.
 */
export async function clickWithRetry(
  page: Page,
  selector: string,
  options: {
    maxRetries?: number;
    waitBefore?: number;
  } = {}
): Promise<void> {
  const { maxRetries = 3, waitBefore = 100 } = options;

  await withRetry(
    async () => {
      await sleep(waitBefore);
      await page.waitForSelector(selector, { visible: true, timeout: 5000 });
      await page.click(selector);
    },
    { maxRetries }
  );
}

/**
 * Type text with retry.
 */
export async function typeWithRetry(
  page: Page,
  selector: string,
  text: string,
  options: {
    maxRetries?: number;
    clearFirst?: boolean;
  } = {}
): Promise<void> {
  const { maxRetries = 3, clearFirst = true } = options;

  await withRetry(
    async () => {
      await page.waitForSelector(selector, { visible: true, timeout: 5000 });

      if (clearFirst) {
        await page.click(selector, { clickCount: 3 });
      }

      await page.type(selector, text);
    },
    { maxRetries }
  );
}

/**
 * Take debug screenshot with context.
 */
export async function debugScreenshot(
  browserManager: BrowserManager,
  name: string,
  context?: Record<string, unknown>
): Promise<string> {
  const path = await browserManager.screenshot(name);

  if (context) {
    const { writeFile } = await import("node:fs/promises");
    const { dirname, join } = await import("node:path");
    const contextPath = join(dirname(path), "context.json");
    await writeFile(contextPath, JSON.stringify(context, null, 2));
  }

  return path;
}

/**
 * Wait for network to be idle.
 */
export async function waitForNetworkIdle(
  page: Page,
  options: { timeout?: number; idleTime?: number } = {}
): Promise<void> {
  const { timeout = 30000, idleTime = 500 } = options;

  await page.waitForNetworkIdle({
    timeout,
    idleTime,
  });
}

/**
 * Extract text from element.
 */
export async function getText(page: Page, selector: string): Promise<string> {
  const element = await page.$(selector);
  if (!element) return "";

  return element.evaluate((el) => {
    const tagName = el.tagName.toLowerCase();
    if (tagName === "input" || tagName === "textarea") {
      return (el as HTMLInputElement).value;
    }
    return el.textContent ?? "";
  });
}

/**
 * Return the first non-empty value from a list of strings.
 */
export function selectFirstNonEmptyValue(values: string[]): string {
  for (const value of values) {
    if (value.trim().length > 0) {
      return value;
    }
  }
  return "";
}

/**
 * Check if element exists.
 */
export async function elementExists(page: Page, selector: string): Promise<boolean> {
  const element = await page.$(selector);
  return element !== null;
}

/**
 * Wait for element to disappear.
 */
export async function waitForElementToDisappear(
  page: Page,
  selector: string,
  timeout: number = 30000
): Promise<void> {
  await page.waitForFunction(
    (sel: string) => !document.querySelector(sel),
    { timeout },
    selector
  );
}

/**
 * Wait until a condition returns a truthy value.
 */
export async function waitForCondition<T>(
  condition: () => T | false | null | undefined | Promise<T | false | null | undefined>,
  options: {
    timeoutMs?: number;
    intervalMs?: number;
    description?: string;
  } = {}
): Promise<T> {
  // Pseudocode:
  // - record start time
  // - loop: evaluate condition
  // - return the value once it is truthy
  // - throw after timeout
  // - sleep between polls to avoid busy waiting
  const { timeoutMs = 5000, intervalMs = 50, description = "condition" } = options;
  const startTime = Date.now();

  while (true) {
    const result = await condition();
    if (result !== false && result !== null && result !== undefined) {
      return result;
    }

    if (Date.now() - startTime > timeoutMs) {
      throw new Error(`Timeout waiting for ${description} after ${timeoutMs}ms`);
    }

    await sleep(intervalMs);
  }
}

/**
 * Sleep helper.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Safe page.evaluate with error handling.
 */
export async function safeEvaluate<T>(
  page: Page,
  fn: () => T | Promise<T>
): Promise<T | null> {
  try {
    return await page.evaluate(fn);
  } catch {
    return null;
  }
}
