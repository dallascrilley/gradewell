import Anthropic from "@anthropic-ai/sdk";
import type { TestCase, GradingConfig, GradeResult, Grader } from "../types.js";

const DEFAULT_GRADING_MODEL = "claude-3-5-sonnet-20241022";

/**
 * Create an LLM-based grader.
 */
export function createLlmGrader(client: Anthropic, model?: string): Grader {
  return {
    async grade(
      output: string,
      testCase: TestCase,
      config: GradingConfig
    ): Promise<GradeResult> {
      return llmGrade(client, output, testCase, config, model);
    },
  };
}

/**
 * Grade output using Claude as the evaluator.
 * Following Anthropic's recommendation: ask LLM to reason first, then score.
 */
export async function llmGrade(
  client: Anthropic,
  output: string,
  testCase: TestCase,
  config: GradingConfig,
  model: string = DEFAULT_GRADING_MODEL
): Promise<GradeResult> {
  const rubric = config.rubric ?? testCase.gradingCriteria;
  if (!rubric) {
    return {
      passed: false,
      reasoning: "No rubric or grading criteria provided for LLM grading",
    };
  }

  const scale = config.scale ?? { min: 1, max: 5 };
  const passThreshold = (scale.max + scale.min) / 2;

  const systemPrompt = `You are an expert evaluator. Your task is to grade an AI assistant's response based on a rubric.

First, analyze the response thoroughly. Then provide your evaluation.

Rubric:
${rubric}

Scoring scale: ${scale.min} (worst) to ${scale.max} (best)
A score of ${Math.ceil(passThreshold)} or higher is considered passing.

You MUST respond with valid JSON in exactly this format:
{
  "reasoning": "Your detailed analysis of the response quality",
  "score": <number between ${scale.min} and ${scale.max}>
}`;

  const userPrompt = `Input variables provided to the AI:
${JSON.stringify(testCase.variables, null, 2)}

AI Response to evaluate:
${output}

Please evaluate this response according to the rubric and provide your JSON evaluation.`;

  try {
    const response = await client.messages.create({
      model,
      max_tokens: 1024,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });

    // Extract text content
    const textContent = response.content.find((c) => c.type === "text");
    if (!textContent || textContent.type !== "text") {
      return {
        passed: false,
        reasoning: "No text response from grading model",
      };
    }

    // Parse JSON response
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        passed: false,
        reasoning: `Could not parse grading response: ${textContent.text.slice(0, 200)}`,
      };
    }

    const result = JSON.parse(jsonMatch[0]) as { reasoning: string; score: number };

    const score = Math.max(scale.min, Math.min(scale.max, result.score));
    const normalizedScore = (score - scale.min) / (scale.max - scale.min);
    const passed = score >= passThreshold;

    return {
      passed,
      score: normalizedScore,
      reasoning: `Score: ${score}/${scale.max}\n${result.reasoning}`,
    };
  } catch (error) {
    return {
      passed: false,
      reasoning: `LLM grading error: ${(error as Error).message}`,
    };
  }
}
