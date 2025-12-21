import type { EvalSuite } from "../types.js";
import { EvalSuiteSchema } from "../types.js";
import {
  readJson,
  writeJson,
  deleteJson,
  listJsonFiles,
  getSuitesDir,
  getSuitePath,
} from "./index.js";

/**
 * Save an eval suite to storage.
 */
export async function saveSuite(suite: EvalSuite): Promise<void> {
  // Validate before saving
  EvalSuiteSchema.parse(suite);
  await writeJson(getSuitePath(suite.id), suite);
}

/**
 * Get an eval suite by ID.
 */
export async function getSuite(id: string): Promise<EvalSuite | null> {
  const data = await readJson<EvalSuite>(getSuitePath(id));
  if (data) {
    return EvalSuiteSchema.parse(data);
  }
  return null;
}

/**
 * List all suite IDs.
 */
export async function listSuiteIds(): Promise<string[]> {
  return listJsonFiles(getSuitesDir());
}

/**
 * List all eval suites.
 */
export async function listSuites(): Promise<EvalSuite[]> {
  const ids = await listSuiteIds();
  const suites: EvalSuite[] = [];
  for (const id of ids) {
    const suite = await getSuite(id);
    if (suite) {
      suites.push(suite);
    }
  }
  return suites;
}

/**
 * Delete an eval suite by ID.
 */
export async function deleteSuite(id: string): Promise<boolean> {
  return deleteJson(getSuitePath(id));
}

/**
 * Check if a suite exists.
 */
export async function suiteExists(id: string): Promise<boolean> {
  const suite = await getSuite(id);
  return suite !== null;
}

/**
 * List suites for a specific prompt.
 */
export async function listSuitesForPrompt(promptId: string): Promise<EvalSuite[]> {
  const suites = await listSuites();
  return suites.filter((s) => s.promptId === promptId);
}
