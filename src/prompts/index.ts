import { nanoid } from "nanoid";
import type { Prompt } from "../types.js";
import { savePrompt, getPrompt, getNextVersion } from "../storage/prompts.js";

/**
 * Extract variable names from a string using {{variable}} syntax.
 */
export function extractVariables(text: string): string[] {
  const regex = /\{\{(\w+)\}\}/g;
  const variables = new Set<string>();
  let match;

  while ((match = regex.exec(text)) !== null) {
    const varName = match[1];
    if (varName) {
      variables.add(varName);
    }
  }

  return Array.from(variables).sort();
}

/**
 * Substitute variables in a string with their values.
 */
export function substituteVariables(
  text: string,
  variables: Record<string, string>
): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    return variables[name] ?? `{{${name}}}`;
  });
}

/**
 * Validate that all required variables are provided.
 */
export function validateVariables(
  required: string[],
  provided: Record<string, string>
): { valid: boolean; missing: string[] } {
  const missing = required.filter((v) => !(v in provided));
  return {
    valid: missing.length === 0,
    missing,
  };
}

export interface CreatePromptOptions {
  name: string;
  systemPrompt: string;
  userMessage: string;
  model?: string;
}

/**
 * Create a new prompt.
 */
export async function createPrompt(options: CreatePromptOptions): Promise<Prompt> {
  const { name, systemPrompt, userMessage, model = "claude-sonnet-4-20250514" } = options;

  // Extract variables from both system and user messages
  const systemVars = extractVariables(systemPrompt);
  const userVars = extractVariables(userMessage);
  const variables = Array.from(new Set([...systemVars, ...userVars])).sort();

  const now = new Date().toISOString();
  const prompt: Prompt = {
    id: nanoid(8),
    name,
    version: 1,
    systemPrompt,
    userMessage,
    variables,
    model,
    createdAt: now,
    updatedAt: now,
  };

  await savePrompt(prompt);
  return prompt;
}

export interface UpdatePromptOptions {
  systemPrompt?: string;
  userMessage?: string;
  model?: string;
  name?: string;
}

/**
 * Update an existing prompt, creating a new version.
 */
export async function updatePrompt(
  id: string,
  options: UpdatePromptOptions
): Promise<Prompt | null> {
  const existing = await getPrompt(id);
  if (!existing) {
    return null;
  }

  const systemPrompt = options.systemPrompt ?? existing.systemPrompt;
  const userMessage = options.userMessage ?? existing.userMessage;

  // Re-extract variables
  const systemVars = extractVariables(systemPrompt);
  const userVars = extractVariables(userMessage);
  const variables = Array.from(new Set([...systemVars, ...userVars])).sort();

  const nextVersion = await getNextVersion(id);
  const now = new Date().toISOString();

  const updated: Prompt = {
    ...existing,
    name: options.name ?? existing.name,
    version: nextVersion,
    systemPrompt,
    userMessage,
    variables,
    model: options.model ?? existing.model,
    updatedAt: now,
  };

  await savePrompt(updated);
  return updated;
}

/**
 * Format a prompt with substituted variables for display.
 */
export function formatPrompt(
  prompt: Prompt,
  variables: Record<string, string>
): { system: string; user: string } {
  return {
    system: substituteVariables(prompt.systemPrompt, variables),
    user: substituteVariables(prompt.userMessage, variables),
  };
}
