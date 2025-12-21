import Anthropic from "@anthropic-ai/sdk";
import { nanoid } from "nanoid";
import type { Prompt, TestCase } from "../types.js";

const DEFAULT_GENERATION_MODEL = "claude-3-5-sonnet-20241022";

export interface GenerateTestCasesOptions {
  prompt: Prompt;
  description: string;
  count?: number;
  includeEdgeCases?: boolean;
}

/**
 * Generate test cases using Claude.
 */
export async function generateTestCases(
  client: Anthropic,
  options: GenerateTestCasesOptions,
  model: string = DEFAULT_GENERATION_MODEL
): Promise<TestCase[]> {
  const { prompt, description, count = 5, includeEdgeCases = true } = options;

  const systemMessage = `You are a test case generator for prompt evaluation. Your task is to generate diverse, high-quality test cases that thoroughly test a prompt.

The prompt under test has these variables: ${prompt.variables.join(", ")}

System prompt being tested:
${prompt.systemPrompt}

User message template:
${prompt.userMessage}

Guidelines:
1. Generate test cases that cover normal use cases
2. ${includeEdgeCases ? "Include edge cases (empty inputs, long inputs, special characters, unusual scenarios)" : "Focus on typical use cases"}
3. Each test case should have values for all variables: ${prompt.variables.join(", ")}
4. Optionally include gradingCriteria for each test case to describe what a good response looks like

You MUST respond with valid JSON in this exact format:
{
  "testCases": [
    {
      "variables": { ${prompt.variables.map((v) => `"${v}": "value"`).join(", ")} },
      "gradingCriteria": "Description of what a good response should include"
    }
  ]
}`;

  const userMessage = `Generate ${count} test cases for this prompt.

Description of desired test coverage:
${description}

Remember to:
- Cover the scenarios described above
- Include diverse inputs
- ${includeEdgeCases ? "Include edge cases" : "Focus on typical cases"}
- Provide gradingCriteria for each test case`;

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    messages: [{ role: "user", content: userMessage }],
    system: systemMessage,
  });

  // Extract text content
  const textContent = response.content.find((c) => c.type === "text");
  if (!textContent || textContent.type !== "text") {
    throw new Error("No text response from test case generation");
  }

  // Parse JSON response
  const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`Could not parse test cases from response: ${textContent.text.slice(0, 500)}`);
  }

  const result = JSON.parse(jsonMatch[0]) as {
    testCases: Array<{
      variables: Record<string, string>;
      gradingCriteria?: string;
      expectedOutput?: string;
    }>;
  };

  if (!Array.isArray(result.testCases)) {
    throw new Error("Response does not contain testCases array");
  }

  // Convert to TestCase objects with IDs
  return result.testCases.map((tc) => ({
    id: nanoid(8),
    variables: tc.variables,
    gradingCriteria: tc.gradingCriteria,
    expectedOutput: tc.expectedOutput,
  }));
}

/**
 * Generate edge case test cases.
 */
export async function generateEdgeCases(
  client: Anthropic,
  prompt: Prompt,
  count: number = 3,
  model: string = DEFAULT_GENERATION_MODEL
): Promise<TestCase[]> {
  return generateTestCases(
    client,
    {
      prompt,
      description:
        "Focus on edge cases: empty strings, very long inputs, special characters, unusual or adversarial inputs, boundary conditions",
      count,
      includeEdgeCases: true,
    },
    model
  );
}
