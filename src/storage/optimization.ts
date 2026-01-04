import * as path from "node:path";
import * as fs from "node:fs/promises";
import {
  type OptimizationRun,
  OptimizationRunSchema,
} from "../types.js";
import { ensureDir, readJson, writeJson, listJsonFiles } from "./index.js";

const EVALS_DIR = "evals";
const OPTIMIZATIONS_DIR = "optimizations";

/**
 * Validate that an ID contains only safe characters.
 */
function validateId(id: string, type: string): void {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    throw new Error(
      `Invalid ${type} ID: "${id}" - must contain only alphanumeric characters, underscores, or hyphens`
    );
  }
}

/**
 * Safely join paths and verify the result stays within the base directory.
 */
function safePathJoin(baseDir: string, ...segments: string[]): string {
  const resolvedBase = path.resolve(baseDir);
  const resolved = path.resolve(baseDir, ...segments);

  if (!resolved.startsWith(resolvedBase + path.sep) && resolved !== resolvedBase) {
    throw new Error("Path traversal detected: path escapes base directory");
  }

  return resolved;
}

/**
 * Get the directory for optimization runs.
 */
export function getOptimizationsDir(): string {
  return path.join(EVALS_DIR, OPTIMIZATIONS_DIR);
}

/**
 * Get the directory for optimization runs of a specific suite.
 */
export function getSuiteOptimizationsDir(suiteId: string): string {
  validateId(suiteId, "suite");
  return safePathJoin(getOptimizationsDir(), suiteId);
}

/**
 * Get the path to a specific optimization run file.
 */
export function getOptimizationPath(suiteId: string, runId: string): string {
  validateId(suiteId, "suite");
  validateId(runId, "optimization");
  return safePathJoin(getSuiteOptimizationsDir(suiteId), `${runId}.json`);
}

/**
 * Save an optimization run to storage.
 */
export async function saveOptimizationRun(run: OptimizationRun): Promise<void> {
  // Validate against schema
  OptimizationRunSchema.parse(run);

  const filePath = getOptimizationPath(run.suiteId, run.id);
  await writeJson(filePath, run);
}

/**
 * Get a specific optimization run by ID.
 */
export async function getOptimizationRun(
  suiteId: string,
  runId: string
): Promise<OptimizationRun | null> {
  const filePath = getOptimizationPath(suiteId, runId);
  const data = await readJson<OptimizationRun>(filePath);

  if (data) {
    // Validate on read
    return OptimizationRunSchema.parse(data);
  }

  return null;
}

/**
 * List all optimization runs for a suite.
 * Returns runs sorted by startedAt (newest first).
 */
export async function listOptimizationRuns(
  suiteId: string
): Promise<OptimizationRun[]> {
  const dir = getSuiteOptimizationsDir(suiteId);
  const ids = await listJsonFiles(dir);

  const runs: OptimizationRun[] = [];
  for (const id of ids) {
    const run = await getOptimizationRun(suiteId, id);
    if (run) {
      runs.push(run);
    }
  }

  // Sort by startedAt descending (newest first)
  return runs.sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
}

/**
 * Get the most recent optimization run for a suite.
 */
export async function getLatestOptimizationRun(
  suiteId: string
): Promise<OptimizationRun | null> {
  const runs = await listOptimizationRuns(suiteId);
  return runs[0] ?? null;
}

/**
 * Delete an optimization run.
 */
export async function deleteOptimizationRun(
  suiteId: string,
  runId: string
): Promise<boolean> {
  const filePath = getOptimizationPath(suiteId, runId);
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
 * Update an in-progress optimization run.
 * Useful for saving intermediate state during the optimization loop.
 */
export async function updateOptimizationRun(
  run: OptimizationRun
): Promise<void> {
  await saveOptimizationRun(run);
}
