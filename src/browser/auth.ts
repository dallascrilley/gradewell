import type { Page } from "puppeteer";
import type { BrowserManager } from "./index.js";

const WORKBENCH_URL = "https://console.anthropic.com/workbench";
const LOGIN_URL = "https://console.anthropic.com/login";

/**
 * Authentication manager for Anthropic Console.
 */
export class AuthManager {
  constructor(private browserManager: BrowserManager) {}

  /**
   * Check if currently logged in.
   */
  async isLoggedIn(): Promise<boolean> {
    const page = this.browserManager.getPage();
    if (!page) return false;

    try {
      await page.goto(WORKBENCH_URL, { waitUntil: "networkidle0" });

      // Check if we're redirected to login
      const currentUrl = page.url();
      if (currentUrl.includes("login") || currentUrl.includes("signin")) {
        return false;
      }

      // Check for workbench elements
      const hasWorkbench = await page.$('[data-testid="workbench"]').then(
        (el) => el !== null,
        () => false
      );

      return hasWorkbench || currentUrl.includes("workbench");
    } catch {
      return false;
    }
  }

  /**
   * Interactive login flow - opens browser for user to log in manually.
   */
  async login(): Promise<boolean> {
    const page = await this.browserManager.launch();

    console.log("Opening login page...");
    await page.goto(LOGIN_URL, { waitUntil: "networkidle0" });

    console.log("Please log in manually in the browser window.");
    console.log("Waiting for successful login...");

    // Wait for redirect to workbench or console dashboard
    try {
      await page.waitForFunction(
        () => {
          const url = window.location.href;
          return (
            url.includes("workbench") ||
            url.includes("dashboard") ||
            url.includes("console.anthropic.com")
          ) && !url.includes("login");
        },
        { timeout: 120000 } // 2 minutes for manual login
      );

      // Save session
      await this.browserManager.saveSession();
      console.log("Login successful! Session saved.");

      return true;
    } catch (error) {
      console.error("Login timed out or failed.");
      await this.browserManager.screenshot("login-failed");
      return false;
    }
  }

  /**
   * Navigate to Workbench and verify access.
   */
  async navigateToWorkbench(): Promise<Page> {
    const page = this.browserManager.getPage();
    if (!page) {
      throw new Error("Browser not launched");
    }

    await page.goto(WORKBENCH_URL, { waitUntil: "networkidle0" });

    // Check if login is required
    const currentUrl = page.url();
    if (currentUrl.includes("login")) {
      throw new Error("Not logged in. Run 'browser login' first.");
    }

    return page;
  }

  /**
   * Logout and clear session.
   */
  async logout(): Promise<void> {
    await this.browserManager.clearSession();
    const page = this.browserManager.getPage();
    if (page) {
      // Clear cookies in browser
      const client = await page.createCDPSession();
      await client.send("Network.clearBrowserCookies");
    }
    console.log("Logged out and session cleared.");
  }

  /**
   * Get session status.
   */
  async getStatus(): Promise<{
    loggedIn: boolean;
    sessionExists: boolean;
    url?: string;
  }> {
    const page = this.browserManager.getPage();

    // Check if session file exists
    let sessionExists = false;
    try {
      const { readFile } = await import("node:fs/promises");
      const { homedir } = await import("node:os");
      const { join } = await import("node:path");
      await readFile(join(homedir(), ".claude-eval-session", "cookies.json"));
      sessionExists = true;
    } catch {
      sessionExists = false;
    }

    const loggedIn = await this.isLoggedIn();

    return {
      loggedIn,
      sessionExists,
      url: page?.url(),
    };
  }
}

/**
 * Create an auth manager.
 */
export function createAuthManager(browserManager: BrowserManager): AuthManager {
  return new AuthManager(browserManager);
}
