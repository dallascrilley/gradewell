import puppeteer, { Browser, Page } from "puppeteer";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { homedir } from "node:os";

const SESSION_DIR = path.join(homedir(), ".claude-eval-session");
const COOKIES_FILE = path.join(SESSION_DIR, "cookies.json");
const NO_SANDBOX_ARGS = ["--no-sandbox", "--disable-setuid-sandbox"];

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

function shouldDisableSandboxFromEnv(): boolean {
  return process.env["WORKBENCH_BROWSER_NO_SANDBOX"] === "1";
}

function shouldDisableSandboxForEnvironment(): boolean {
  // Explicit opt-in via environment variable
  if (shouldDisableSandboxFromEnv()) {
    return true;
  }

  // Running as root requires --no-sandbox (Chromium limitation)
  if (typeof process.getuid === "function" && process.getuid() === 0) {
    return true;
  }

  // For CI/other environments, rely on the sandbox error fallback (isSandboxError)
  // Set WORKBENCH_BROWSER_NO_SANDBOX=1 explicitly if sandbox is unavailable
  return false;
}

function isSandboxError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("no usable sandbox") ||
    message.includes("running as root") ||
    message.includes("--no-sandbox")
  );
}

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

    // Build browser args - sandbox is enabled by default for security
    const args = ["--disable-blink-features=AutomationControlled"];
    const disableSandbox = shouldDisableSandboxForEnvironment();
    const initialArgs = disableSandbox ? [...args, ...NO_SANDBOX_ARGS] : args;

    try {
      this.browser = await puppeteer.launch({
        headless: this.config.headless,
        slowMo: this.config.slowMo,
        args: initialArgs,
        protocolTimeout: 300000, // 5 minutes for heavy JS pages
      });
    } catch (error) {
      if (!disableSandbox && isSandboxError(error)) {
        this.browser = await puppeteer.launch({
          headless: this.config.headless,
          slowMo: this.config.slowMo,
          args: [...args, ...NO_SANDBOX_ARGS],
          protocolTimeout: 300000,
        });
      } else {
        throw error;
      }
    }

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
   * Get the current browser instance.
   */
  getBrowser(): Browser | null {
    return this.browser;
  }

  /**
   * Save current session cookies.
   */
  async saveSession(): Promise<void> {
    if (!this.page) return;

    // Create session directory with restrictive permissions (user-only)
    await fs.mkdir(SESSION_DIR, { recursive: true, mode: 0o700 });

    // Best-effort harden directory permissions (fixes existing dirs from older versions)
    try {
      await fs.chmod(SESSION_DIR, 0o700);
    } catch {
      // Ignore if chmod fails (e.g., not owner)
    }

    const cookies = await this.page.cookies();
    // Write cookies file with restrictive permissions (user read/write only)
    await fs.writeFile(COOKIES_FILE, JSON.stringify(cookies, null, 2), {
      mode: 0o600,
    });

    // Best-effort harden file permissions (fixes existing files from older versions)
    try {
      await fs.chmod(COOKIES_FILE, 0o600);
    } catch {
      // Ignore if chmod fails
    }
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
