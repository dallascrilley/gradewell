import type { Prompt } from "../types.js";
import { PromptSchema } from "../types.js";
import {
  readJson,
  writeJson,
  deleteJson,
  listJsonFiles,
  getPromptsDir,
  getPromptPath,
} from "./index.js";

/**
 * Save a prompt to storage.
 */
export async function savePrompt(prompt: Prompt): Promise<void> {
  // Validate before saving
  PromptSchema.parse(prompt);
  await writeJson(getPromptPath(prompt.id), prompt);
}

/**
 * Get a prompt by ID.
 */
export async function getPrompt(id: string): Promise<Prompt | null> {
  const data = await readJson<Prompt>(getPromptPath(id));
  if (data) {
    return PromptSchema.parse(data);
  }
  return null;
}

/**
 * List all prompt IDs.
 */
export async function listPromptIds(): Promise<string[]> {
  return listJsonFiles(getPromptsDir());
}

/**
 * List all prompts.
 */
export async function listPrompts(): Promise<Prompt[]> {
  const ids = await listPromptIds();
  const prompts: Prompt[] = [];
  for (const id of ids) {
    const prompt = await getPrompt(id);
    if (prompt) {
      prompts.push(prompt);
    }
  }
  return prompts;
}

/**
 * Delete a prompt by ID.
 */
export async function deletePrompt(id: string): Promise<boolean> {
  return deleteJson(getPromptPath(id));
}

/**
 * Check if a prompt exists.
 */
export async function promptExists(id: string): Promise<boolean> {
  const prompt = await getPrompt(id);
  return prompt !== null;
}

/**
 * Get the next version number for a prompt.
 */
export async function getNextVersion(id: string): Promise<number> {
  const prompt = await getPrompt(id);
  return prompt ? prompt.version + 1 : 1;
}
