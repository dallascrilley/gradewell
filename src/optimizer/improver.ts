import Anthropic from "@anthropic-ai/sdk";
import type {
  Prompt,
  FailureAnalysis,
  PromptImprovement,
  PromptChange,
} from "../types.js";
import { updatePrompt } from "../prompts/index.js";

/**
 * Generate prompt improvements based on failure analysis.
 */
export async function generateImprovement(
  client: Anthropic,
  prompt: Prompt,
  failureAnalysis: FailureAnalysis,
  previousImprovements: PromptImprovement[],
  model: string
): Promise<PromptImprovement> {
  const systemPromptText = `You are an expert prompt engineer improving a prompt based on evaluation failures.

Your task is to suggest specific, minimal changes that will fix the identified failure patterns.

Guidelines:
- Make targeted changes that directly address the failures
- Be conservative - make the smallest changes that will fix the issues
- Don't change parts of the prompt that are working well
- Avoid changes that might break passing test cases
- If previous improvements didn't help, try a different approach

Change types:
- "add": Insert new text at a specific location
- "modify": Replace existing text with new text
- "remove": Delete text that's causing problems

You MUST respond with valid JSON in exactly this format:
{
  "systemPromptChanges": [
    {
      "type": "add|modify|remove",
      "location": "Description of where (e.g., 'at the beginning', 'after the first paragraph')",
      "before": "Original text (required for modify/remove, omit for add)",
      "after": "New text (required for add/modify, omit for remove)",
      "rationale": "Why this change will help"
    }
  ],
  "userMessageChanges": [...],
  "reasoning": "Overall explanation of why these changes will improve the prompt",
  "expectedImpact": "Expected improvement (e.g., 'Should fix formatting issues affecting ~40% of failures')"
}

If no changes are needed, return empty arrays for the changes.`;

  const previousImprovementsSummary =
    previousImprovements.length > 0
      ? `\n\nPrevious improvements that were tried (avoid repeating similar changes):\n${previousImprovements
          .map((imp, i) => `${i + 1}. ${imp.reasoning}`)
          .join("\n")}`
      : "";

  const userPromptText = `Current prompt to improve:

--- SYSTEM PROMPT ---
${prompt.systemPrompt}

--- USER MESSAGE ---
${prompt.userMessage}

--- FAILURE ANALYSIS ---
Total failures: ${failureAnalysis.totalFailed}

Failure categories:
${failureAnalysis.failureCategories
  .map((cat) => `- ${cat.name} (${cat.count} cases, ${cat.percentage.toFixed(1)}%): ${cat.description || ""}`)
  .join("\n")}

Common patterns:
${failureAnalysis.commonPatterns.map((p) => `- ${p}`).join("\n")}

Suggested fixes from analysis:
${failureAnalysis.suggestedFixes.map((f) => `- ${f}`).join("\n")}

Representative failure examples:
${failureAnalysis.representativeExamples
  .slice(0, 3)
  .map(
    (ex) => `
Input: ${JSON.stringify(ex.input)}
Output (truncated): ${ex.output.slice(0, 200)}...
Grader reasoning: ${ex.reasoning}
`
  )
  .join("\n---\n")}
${previousImprovementsSummary}

Please suggest specific changes to fix these issues. Respond with JSON.`;

  try {
    const response = await client.messages.create({
      model,
      max_tokens: 2048,
      messages: [{ role: "user", content: userPromptText }],
      system: systemPromptText,
    });

    const textContent = response.content.find((c) => c.type === "text");
    if (!textContent || textContent.type !== "text") {
      return emptyImprovement("No response from LLM");
    }

    // Parse JSON response
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return emptyImprovement("Could not parse LLM response");
    }

    const result = JSON.parse(jsonMatch[0]) as PromptImprovement;

    // Validate and sanitize
    return {
      systemPromptChanges: sanitizeChanges(result.systemPromptChanges),
      userMessageChanges: sanitizeChanges(result.userMessageChanges),
      reasoning: result.reasoning || "No reasoning provided",
      expectedImpact: result.expectedImpact,
    };
  } catch (error) {
    return emptyImprovement(`LLM error: ${(error as Error).message}`);
  }
}

/**
 * Apply improvements to create a new prompt version.
 */
export async function applyImprovement(
  promptId: string,
  prompt: Prompt,
  improvement: PromptImprovement
): Promise<Prompt | null> {
  // Apply changes to system prompt
  let newSystemPrompt = prompt.systemPrompt;
  for (const change of improvement.systemPromptChanges) {
    newSystemPrompt = applyChange(newSystemPrompt, change);
  }

  // Apply changes to user message
  let newUserMessage = prompt.userMessage;
  for (const change of improvement.userMessageChanges) {
    newUserMessage = applyChange(newUserMessage, change);
  }

  // Only update if something changed
  if (
    newSystemPrompt === prompt.systemPrompt &&
    newUserMessage === prompt.userMessage
  ) {
    return null;
  }

  return updatePrompt(promptId, {
    systemPrompt: newSystemPrompt,
    userMessage: newUserMessage,
  });
}

/**
 * Apply a single change to text.
 */
function applyChange(text: string, change: PromptChange): string {
  switch (change.type) {
    case "add": {
      // Add at the specified location
      const location = change.location.toLowerCase();
      if (location.includes("beginning") || location.includes("start")) {
        return `${change.after || ""}\n\n${text}`;
      } else if (location.includes("end")) {
        return `${text}\n\n${change.after || ""}`;
      } else if (change.before && text.includes(change.before)) {
        // Add after a specific text
        return text.replace(change.before, `${change.before}\n${change.after || ""}`);
      } else {
        // Default: add at the end
        return `${text}\n\n${change.after || ""}`;
      }
    }

    case "modify": {
      if (change.before && change.after && text.includes(change.before)) {
        return text.replace(change.before, change.after);
      }
      // If the exact text isn't found, try a fuzzy match
      // This helps when whitespace or minor differences exist
      if (change.before && change.after) {
        const normalizedBefore = change.before.trim();
        const normalizedText = text;
        if (normalizedText.includes(normalizedBefore)) {
          return normalizedText.replace(normalizedBefore, change.after.trim());
        }
      }
      return text;
    }

    case "remove": {
      if (change.before && text.includes(change.before)) {
        return text.replace(change.before, "").replace(/\n{3,}/g, "\n\n");
      }
      return text;
    }

    default:
      return text;
  }
}

/**
 * Sanitize and validate prompt changes.
 */
function sanitizeChanges(changes: PromptChange[] | undefined): PromptChange[] {
  if (!Array.isArray(changes)) {
    return [];
  }

  return changes
    .filter((change) => {
      // Must have valid type
      if (!["add", "modify", "remove"].includes(change.type)) {
        return false;
      }
      // Add/modify must have 'after', modify/remove must have 'before'
      if (change.type === "add" && !change.after) {
        return false;
      }
      if (change.type === "modify" && (!change.before || !change.after)) {
        return false;
      }
      if (change.type === "remove" && !change.before) {
        return false;
      }
      return true;
    })
    .map((change) => ({
      type: change.type,
      location: change.location || "unspecified",
      before: change.before,
      after: change.after,
      rationale: change.rationale || "No rationale provided",
    }));
}

/**
 * Create an empty improvement result.
 */
function emptyImprovement(reasoning: string): PromptImprovement {
  return {
    systemPromptChanges: [],
    userMessageChanges: [],
    reasoning,
  };
}

/**
 * Format improvement for display.
 */
export function formatImprovement(improvement: PromptImprovement): string {
  const lines: string[] = [];

  if (improvement.systemPromptChanges.length > 0) {
    lines.push("System prompt changes:");
    for (const change of improvement.systemPromptChanges) {
      lines.push(`  [${change.type.toUpperCase()}] ${change.location}`);
      if (change.before) {
        lines.push(`    Before: "${truncate(change.before, 50)}"`);
      }
      if (change.after) {
        lines.push(`    After: "${truncate(change.after, 50)}"`);
      }
      lines.push(`    Reason: ${change.rationale}`);
    }
  }

  if (improvement.userMessageChanges.length > 0) {
    lines.push("User message changes:");
    for (const change of improvement.userMessageChanges) {
      lines.push(`  [${change.type.toUpperCase()}] ${change.location}`);
      if (change.before) {
        lines.push(`    Before: "${truncate(change.before, 50)}"`);
      }
      if (change.after) {
        lines.push(`    After: "${truncate(change.after, 50)}"`);
      }
      lines.push(`    Reason: ${change.rationale}`);
    }
  }

  if (lines.length === 0) {
    lines.push("No changes suggested");
  }

  lines.push(`\nReasoning: ${improvement.reasoning}`);
  if (improvement.expectedImpact) {
    lines.push(`Expected impact: ${improvement.expectedImpact}`);
  }

  return lines.join("\n");
}

/**
 * Truncate string with ellipsis.
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}
