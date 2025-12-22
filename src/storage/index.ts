import * as fs from "node:fs/promises";
import * as path from "node:path";

/**
 * Base storage utilities for JSON file operations.
 */

const EVALS_DIR = "evals";
const RESULTS_DIR = "results";

/**
 * Validate that an ID contains only safe characters.
 * Prevents path traversal attacks and ensures cross-platform compatibility.
 */
function validateId(id: string, type: string): void {
  if (id.trim().length === 0) {
    throw new Error(`Invalid ${type} ID: "${id}" - ID cannot be empty`);
  }

  if (id === "." || id === "..") {
    throw new Error(`Invalid ${type} ID: "${id}" - reserved path segment`);
  }

  if (id.includes("\0")) {
    throw new Error(`Invalid ${type} ID: "${id}" - contains null byte`);
  }

  if (id.includes("/") || id.includes("\\")) {
    throw new Error(`Invalid ${type} ID: "${id}" - must not contain path separators`);
  }
}

/**
 * Safely join paths and verify the result stays within the base directory.
 * Prevents path traversal attacks.
 */
function safePathJoin(baseDir: string, ...segments: string[]): string {
  const resolvedBase = path.resolve(baseDir);
  const resolved = path.resolve(baseDir, ...segments);

  // Ensure the resolved path is within the base directory
  if (!resolved.startsWith(resolvedBase + path.sep) && resolved !== resolvedBase) {
    throw new Error("Path traversal detected: path escapes base directory");
  }

  return resolved;
}

/**
 * Ensure a directory exists, creating it if necessary.
 */
export async function ensureDir(dirPath: string): Promise<void> {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (error) {
    // Directory already exists, ignore
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
      throw error;
    }
  }
}

/**
 * Read and parse a JSON file.
 */
export async function readJson<T>(filePath: string): Promise<T | null> {
  try {
    const content = await fs.readFile(filePath, "utf-8");
    return JSON.parse(content) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

/**
 * Write data to a JSON file atomically.
 * Writes to a temp file first, then renames to prevent partial writes.
 */
export async function writeJson<T>(filePath: string, data: T): Promise<void> {
  await ensureDir(path.dirname(filePath));
  const tempPath = `${filePath}.${Date.now()}.${process.pid}.tmp`;
  try {
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf-8");
    await fs.rename(tempPath, filePath);
  } catch (error) {
    // Clean up temp file if rename fails
    try {
      await fs.unlink(tempPath);
    } catch {
      // Ignore cleanup errors
    }
    throw error;
  }
}

/**
 * Delete a JSON file.
 */
export async function deleteJson(filePath: string): Promise<boolean> {
  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

/**
 * List all JSON files in a directory.
 */
export async function listJsonFiles(dirPath: string): Promise<string[]> {
  try {
    await ensureDir(dirPath);
    const files = await fs.readdir(dirPath);
    return files.filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", ""));
  } catch {
    return [];
  }
}

/**
 * Get the path to the prompts storage directory.
 */
export function getPromptsDir(): string {
  return path.join(EVALS_DIR, "prompts");
}

/**
 * Get the path to the suites storage directory.
 */
export function getSuitesDir(): string {
  return path.join(EVALS_DIR, "suites");
}

/**
 * Get the path to the results storage directory.
 */
export function getResultsDir(): string {
  return RESULTS_DIR;
}

/**
 * Get the path to a specific prompt file.
 */
export function getPromptPath(id: string): string {
  validateId(id, "prompt");
  return safePathJoin(getPromptsDir(), `${id}.json`);
}

/**
 * Get the path to a specific suite file.
 */
export function getSuitePath(id: string): string {
  validateId(id, "suite");
  return safePathJoin(getSuitesDir(), `${id}.json`);
}

/**
 * Get the path to a specific result file.
 */
export function getResultPath(suiteId: string, timestamp: string): string {
  validateId(suiteId, "suite");
  // Timestamp validation: allow alphanumeric, dashes, underscores, and T (for ISO format)
  if (!/^[A-Za-z0-9_T-]+$/.test(timestamp)) {
    throw new Error(
      `Invalid timestamp: "${timestamp}" - must contain only alphanumeric characters, underscores, dashes, or T`
    );
  }
  return safePathJoin(getResultsDir(), suiteId, `${timestamp}.json`);
}

/**
 * Get the directory for results of a specific suite.
 */
export function getSuiteResultsDir(suiteId: string): string {
  validateId(suiteId, "suite");
  return safePathJoin(getResultsDir(), suiteId);
}
