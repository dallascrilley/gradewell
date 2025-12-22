import * as fs from "node:fs/promises";
import { nanoid } from "nanoid";
import type { TestCase } from "../types.js";
import { TestCaseSchema } from "../types.js";

interface TestCaseInput {
  variables: Record<string, string>;
  expectedOutput?: string;
  gradingCriteria?: string;
}

/**
 * Load test cases from a JSON file.
 */
export async function loadTestCasesFromFile(filePath: string): Promise<TestCase[]> {
  const content = await fs.readFile(filePath, "utf-8");
  return loadTestCasesFromJson(content);
}

/**
 * Load test cases from a JSON string.
 */
export function loadTestCasesFromJson(jsonContent: string): TestCase[] {
  const parsed = JSON.parse(jsonContent) as unknown;

  // Handle array of test cases
  if (Array.isArray(parsed)) {
    return parsed.map(normalizeTestCase);
  }

  // Handle object with testCases property
  if (typeof parsed === "object" && parsed !== null && "testCases" in parsed) {
    const obj = parsed as { testCases: unknown[] };
    if (Array.isArray(obj.testCases)) {
      return obj.testCases.map(normalizeTestCase);
    }
  }

  throw new Error("Invalid test case format: expected array or object with testCases property");
}

/**
 * Normalize a test case input to the TestCase format.
 */
function normalizeTestCase(input: unknown): TestCase {
  if (typeof input !== "object" || input === null) {
    throw new Error("Test case must be an object");
  }

  const obj = input as Record<string, unknown>;

  // If it already has an ID, validate and return
  if ("id" in obj && typeof obj["id"] === "string") {
    return TestCaseSchema.parse(obj);
  }

  // Otherwise, generate an ID
  if (!("variables" in obj) || typeof obj["variables"] !== "object") {
    throw new Error("Test case must have a variables object");
  }
  const testCaseInput = obj as unknown as TestCaseInput;

  return TestCaseSchema.parse({
    id: nanoid(8),
    variables: testCaseInput.variables,
    expectedOutput: testCaseInput.expectedOutput,
    gradingCriteria: testCaseInput.gradingCriteria,
  });
}

/**
 * Export test cases to JSON format.
 */
export function exportTestCasesToJson(testCases: TestCase[]): string {
  return JSON.stringify({ testCases }, null, 2);
}

/**
 * Export test cases to CSV format.
 */
export function exportTestCasesToCsv(testCases: TestCase[]): string {
  if (testCases.length === 0) {
    return "";
  }

  // Get all variable names
  const variableNames = new Set<string>();
  for (const tc of testCases) {
    for (const key of Object.keys(tc.variables)) {
      variableNames.add(key);
    }
  }
  const sortedVarNames = Array.from(variableNames).sort();

  // Build CSV
  const headers = ["id", ...sortedVarNames, "expectedOutput", "gradingCriteria"];
  const rows = testCases.map((tc) => {
    const values = [
      escapeCSV(tc.id),
      ...sortedVarNames.map((v) => escapeCSV(tc.variables[v] ?? "")),
      escapeCSV(tc.expectedOutput ?? ""),
      escapeCSV(tc.gradingCriteria ?? ""),
    ];
    return values.join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}

/**
 * Escape a value for CSV, with formula injection protection.
 */
function escapeCSV(value: string): string {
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
