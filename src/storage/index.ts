import * as fs from "node:fs/promises";
import * as path from "node:path";

/**
 * Base storage utilities for JSON file operations.
 */

const EVALS_DIR = "evals";
const RESULTS_DIR = "results";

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
 * Write data to a JSON file.
 */
export async function writeJson<T>(filePath: string, data: T): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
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
  return path.join(getPromptsDir(), `${id}.json`);
}

/**
 * Get the path to a specific suite file.
 */
export function getSuitePath(id: string): string {
  return path.join(getSuitesDir(), `${id}.json`);
}

/**
 * Get the path to a specific result file.
 */
export function getResultPath(suiteId: string, timestamp: string): string {
  return path.join(getResultsDir(), suiteId, `${timestamp}.json`);
}

/**
 * Get the directory for results of a specific suite.
 */
export function getSuiteResultsDir(suiteId: string): string {
  return path.join(getResultsDir(), suiteId);
}
