import puppeteer, { Browser, Page } from "puppeteer";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { homedir } from "node:os";

const SESSION_DIR = path.join(homedir(), ".claude-eval-session");
const COOKIES_FILE = path.join(SESSION_DIR, "cookies.json");

export interface BrowserConfig {
  headless?: boolean;
  slowMo?: number;
  timeout?: number;
  debugDir?: string;
}

const DEFAULT_CONFIG: Required<BrowserConfig> = {
  headless: false,
  slowMo: 50,
  timeout: 30000,
  debugDir: "./debug",
};

/**
 * Browser manager for Workbench automation.
 */
export class BrowserManager {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private config: Required<BrowserConfig>;

  constructor(config: BrowserConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Launch browser and restore session if available.
   */
  async launch(): Promise<Page> {
    if (this.browser && this.page) {
      return this.page;
    }

    this.browser = await puppeteer.launch({
      headless: this.config.headless,
      slowMo: this.config.slowMo,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
      ],
    });

    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1280, height: 800 });
    await this.page.setDefaultTimeout(this.config.timeout);

    // Restore cookies if available
    await this.restoreSession();

    return this.page;
  }

  /**
   * Get the current page.
   */
  getPage(): Page | null {
    return this.page;
  }

  /**
   * Save current session cookies.
   */
  async saveSession(): Promise<void> {
    if (!this.page) return;

    await fs.mkdir(SESSION_DIR, { recursive: true });
    const cookies = await this.page.cookies();
    await fs.writeFile(COOKIES_FILE, JSON.stringify(cookies, null, 2));
  }

  /**
   * Restore session from saved cookies.
   */
  async restoreSession(): Promise<boolean> {
    if (!this.page) return false;

    try {
      const data = await fs.readFile(COOKIES_FILE, "utf-8");
      const cookies = JSON.parse(data) as Array<Parameters<Page["setCookie"]>[0]>;
      if (!Array.isArray(cookies)) {
        return false;
      }
      await this.page.setCookie(...cookies);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clear saved session.
   */
  async clearSession(): Promise<void> {
    try {
      await fs.unlink(COOKIES_FILE);
    } catch {
      // Ignore if file doesn't exist
    }
  }

  /**
   * Take a screenshot for debugging.
   */
  async screenshot(name: string): Promise<string> {
    if (!this.page) throw new Error("Browser not launched");

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const dir = path.join(this.config.debugDir, `${timestamp}-${name}`);
    await fs.mkdir(dir, { recursive: true });

    const screenshotPath = path.join(dir, "screenshot.png");
    await this.page.screenshot({ path: screenshotPath, fullPage: true });

    // Also save HTML
    const htmlPath = path.join(dir, "page.html");
    const html = await this.page.content();
    await fs.writeFile(htmlPath, html);

    // Save console logs if available
    const consolePath = path.join(dir, "console.txt");
    await fs.writeFile(consolePath, `URL: ${this.page.url()}\nTimestamp: ${timestamp}`);

    return screenshotPath;
  }

  /**
   * Wait for navigation with retry.
   */
  async waitForNavigation(options?: { timeout?: number }): Promise<void> {
    if (!this.page) throw new Error("Browser not launched");
    await this.page.waitForNavigation({
      waitUntil: "networkidle0",
      timeout: options?.timeout ?? this.config.timeout,
    });
  }

  /**
   * Close the browser.
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  /**
   * Check if browser is running.
   */
  isRunning(): boolean {
    return this.browser !== null;
  }
}

/**
 * Create a browser manager instance.
 */
export function createBrowserManager(config?: BrowserConfig): BrowserManager {
  return new BrowserManager(config);
}

// Re-export Page type for consumers
export type { Page, Browser };
