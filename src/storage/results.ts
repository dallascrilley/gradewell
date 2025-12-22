import type { EvalResult } from "../types.js";
import { EvalResultSchema } from "../types.js";
import {
  readJson,
  writeJson,
  listJsonFiles,
  getSuiteResultsDir,
  getResultPath,
  ensureDir,
} from "./index.js";

/**
 * Normalize a result timestamp to the on-disk filename format.
 */
function normalizeResultTimestamp(timestamp: string): string {
  // Pseudocode:
  // - Replace ":" and "." with "-" to match stored filenames.
  return timestamp.replace(/[:.]/g, "-");
}

/**
 * Save an eval result to storage.
 */
export async function saveResult(result: EvalResult): Promise<void> {
  // Validate before saving
  EvalResultSchema.parse(result);
  const timestamp = normalizeResultTimestamp(result.timestamp);
  await writeJson(getResultPath(result.evalSuiteId, timestamp), result);
}

/**
 * Get a specific result by suite ID and timestamp.
 */
export async function getResult(
  suiteId: string,
  timestamp: string
): Promise<EvalResult | null> {
  const normalized = normalizeResultTimestamp(timestamp);
  const data = await readJson<EvalResult>(getResultPath(suiteId, normalized));
  if (data) {
    return EvalResultSchema.parse(data);
  }
  return null;
}

/**
 * Get a specific result by suite ID and result ID.
 * Also accepts timestamp for backwards compatibility.
 */
export async function getResultById(
  suiteId: string,
  id: string
): Promise<EvalResult | null> {
  // Pseudocode:
  // - Try direct timestamp lookup (fast path).
  // - Scan result files until ID matches.
  const byTimestamp = await getResult(suiteId, id);
  if (byTimestamp) {
    return byTimestamp;
  }

  const timestamps = await listResultTimestamps(suiteId);
  for (const ts of timestamps) {
    const result = await getResult(suiteId, ts);
    if (result?.id === id) {
      return result;
    }
  }

  return null;
}

/**
 * List all result timestamps for a suite.
 */
export async function listResultTimestamps(suiteId: string): Promise<string[]> {
  const dir = getSuiteResultsDir(suiteId);
  await ensureDir(dir);
  return listJsonFiles(dir);
}

/**
 * List all results for a suite.
 */
export async function listResults(suiteId: string): Promise<EvalResult[]> {
  const timestamps = await listResultTimestamps(suiteId);
  const results: EvalResult[] = [];
  for (const ts of timestamps) {
    const result = await getResult(suiteId, ts);
    if (result) {
      results.push(result);
    }
  }
  // Sort by timestamp descending (newest first)
  return results.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/**
 * Get the latest result for a suite.
 */
export async function getLatestResult(suiteId: string): Promise<EvalResult | null> {
  const results = await listResults(suiteId);
  return results[0] ?? null;
}

/**
 * Get results filtered by prompt version.
 */
export async function getResultsByVersion(
  suiteId: string,
  version: number
): Promise<EvalResult[]> {
  const results = await listResults(suiteId);
  return results.filter((r) => r.promptVersion === version);
}

/**
 * Get results for comparison across versions.
 */
export async function getResultsForComparison(
  suiteId: string,
  versions: number[]
): Promise<Map<number, EvalResult | undefined>> {
  const results = await listResults(suiteId);
  const comparison = new Map<number, EvalResult | undefined>();

  for (const version of versions) {
    // Get the latest result for each version
    const versionResults = results.filter((r) => r.promptVersion === version);
    comparison.set(version, versionResults[0]);
  }

  return comparison;
}

/**
 * Escape a value for CSV, with formula injection protection.
 */
function escapeCsvCell(value: string): string {
  let escaped = value;

  // Mitigate formula injection: prefix dangerous characters
  const trimmed = escaped.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    escaped = "'" + escaped;
  }

  // Quote if contains special chars (comma, quote, newline, carriage return)
  if (
    escaped.includes(",") ||
    escaped.includes('"') ||
    escaped.includes("\n") ||
    escaped.includes("\r")
  ) {
    return `"${escaped.replace(/"/g, '""')}"`;
  }

  return escaped;
}

/**
 * Export results to CSV format.
 */
export function resultsToCSV(result: EvalResult): string {
  const headers = [
    "test_case_id",
    "passed",
    "score",
    "latency_ms",
    "input_tokens",
    "output_tokens",
    "cost_usd",
    "error",
    "output",
  ];

  const rows = result.results.map((r) => [
    escapeCsvCell(r.testCaseId),
    escapeCsvCell(String(r.passed)),
    escapeCsvCell(r.score?.toString() ?? ""),
    escapeCsvCell(String(r.latencyMs)),
    escapeCsvCell(String(r.inputTokens)),
    escapeCsvCell(String(r.outputTokens)),
    escapeCsvCell(r.costUsd.toFixed(6)),
    escapeCsvCell(r.error ?? ""),
    escapeCsvCell(r.output),
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
