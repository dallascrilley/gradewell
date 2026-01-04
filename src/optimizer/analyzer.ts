import Anthropic from "@anthropic-ai/sdk";
import type {
  EvalResult,
  TestCase,
  TestCaseResult,
  FailureAnalysis,
  FailureCategory,
  FailureExample,
} from "../types.js";

const DEFAULT_MAX_EXAMPLES = 5;

/**
 * Analyze failed test cases to extract patterns and suggest improvements.
 */
export async function analyzeFailures(
  client: Anthropic,
  evalResult: EvalResult,
  testCases: TestCase[],
  model: string
): Promise<FailureAnalysis> {
  // Get failed test case results
  const failures = evalResult.results.filter((r) => !r.passed && !r.error);

  if (failures.length === 0) {
    return {
      totalFailed: 0,
      failureCategories: [],
      commonPatterns: [],
      representativeExamples: [],
      suggestedFixes: [],
    };
  }

  // Create test case lookup
  const testCaseMap = new Map(testCases.map((tc) => [tc.id, tc]));

  // Select representative examples (limit to avoid token overflow)
  const examples = selectRepresentativeExamples(
    failures,
    testCaseMap,
    DEFAULT_MAX_EXAMPLES
  );

  // Use LLM to analyze failure patterns
  const analysis = await analyzeWithLlm(client, failures, examples, model);

  return {
    totalFailed: failures.length,
    ...analysis,
    representativeExamples: examples,
  };
}

/**
 * Select representative examples of failures.
 * Tries to get diverse examples by spreading across different failure modes.
 */
function selectRepresentativeExamples(
  failures: TestCaseResult[],
  testCaseMap: Map<string, TestCase>,
  maxExamples: number
): FailureExample[] {
  const examples: FailureExample[] = [];

  // Sort by score (lowest first) to prioritize worst failures
  const sorted = [...failures].sort(
    (a, b) => (a.score ?? 0) - (b.score ?? 0)
  );

  for (const failure of sorted) {
    if (examples.length >= maxExamples) break;

    const testCase = testCaseMap.get(failure.testCaseId);
    if (!testCase) continue;

    examples.push({
      testCaseId: failure.testCaseId,
      input: failure.input,
      output: failure.output,
      reasoning: failure.reasoning ?? "No grading reasoning available",
    });
  }

  return examples;
}

interface LlmAnalysisResult {
  failureCategories: FailureCategory[];
  commonPatterns: string[];
  suggestedFixes: string[];
}

/**
 * Use LLM to analyze failure patterns.
 */
async function analyzeWithLlm(
  client: Anthropic,
  failures: TestCaseResult[],
  examples: FailureExample[],
  model: string
): Promise<LlmAnalysisResult> {
  const systemPrompt = `You are an expert prompt engineer analyzing evaluation failures.

Your task is to analyze failed test cases and identify patterns that can be fixed through prompt engineering.

Focus on actionable patterns like:
- Missing instructions or context in the prompt
- Ambiguous requirements
- Formatting issues (wrong structure, missing elements)
- Tone/style mismatches
- Edge case handling gaps
- Factual or reasoning errors

You MUST respond with valid JSON in exactly this format:
{
  "failureCategories": [
    {
      "name": "Category name (short, descriptive)",
      "count": <number of failures in this category>,
      "percentage": <percentage of total failures>,
      "testCaseIds": ["id1", "id2"],
      "description": "Brief description of the failure pattern"
    }
  ],
  "commonPatterns": [
    "Pattern 1: Description of what's going wrong",
    "Pattern 2: Another pattern"
  ],
  "suggestedFixes": [
    "Add explicit instruction for X",
    "Clarify the requirement for Y"
  ]
}`;

  const userPrompt = `Analyze these ${failures.length} failed test cases:

${examples
  .map(
    (ex, i) => `
--- Failure ${i + 1} (${ex.testCaseId}) ---
Input variables: ${JSON.stringify(ex.input, null, 2)}

AI Output: ${truncate(ex.output, 500)}

Grader Reasoning: ${ex.reasoning}
`
  )
  .join("\n")}

All failed test case IDs: ${failures.map((f) => f.testCaseId).join(", ")}

Please analyze the patterns and provide your JSON response.`;

  try {
    const response = await client.messages.create({
      model,
      max_tokens: 2048,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });

    const textContent = response.content.find((c) => c.type === "text");
    if (!textContent || textContent.type !== "text") {
      return emptyAnalysis(failures);
    }

    // Parse JSON response
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return emptyAnalysis(failures);
    }

    const result = JSON.parse(jsonMatch[0]) as LlmAnalysisResult;

    // Validate and sanitize the response
    return {
      failureCategories: (result.failureCategories || []).map((cat) => ({
        name: cat.name || "Unknown",
        count: typeof cat.count === "number" ? cat.count : 0,
        percentage: typeof cat.percentage === "number" ? cat.percentage : 0,
        testCaseIds: Array.isArray(cat.testCaseIds) ? cat.testCaseIds : [],
        description: cat.description,
      })),
      commonPatterns: Array.isArray(result.commonPatterns)
        ? result.commonPatterns
        : [],
      suggestedFixes: Array.isArray(result.suggestedFixes)
        ? result.suggestedFixes
        : [],
    };
  } catch (error) {
    console.error("Failed to analyze with LLM:", (error as Error).message);
    return emptyAnalysis(failures);
  }
}

/**
 * Create empty analysis result.
 */
function emptyAnalysis(failures: TestCaseResult[]): LlmAnalysisResult {
  return {
    failureCategories: [
      {
        name: "Unanalyzed failures",
        count: failures.length,
        percentage: 100,
        testCaseIds: failures.map((f) => f.testCaseId),
        description: "Failed to analyze failure patterns",
      },
    ],
    commonPatterns: [],
    suggestedFixes: [],
  };
}

/**
 * Truncate string to max length with ellipsis.
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}
