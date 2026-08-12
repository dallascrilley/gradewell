import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { exactMatchGrade } from "./exact-match.js";
import { stringMatchGrade } from "./string-match.js";
import { regexGrade } from "./regex.js";
import { createLlmGrader, llmGrade } from "./llm.js";
import {
  createGrader,
  gradeOutput,
  describeGradingConfig,
} from "./index.js";
import type { GradingConfig, TestCase } from "../types.js";

function tc(
  partial: Partial<TestCase> & { variables?: Record<string, string> } = {}
): TestCase {
  return {
    id: partial.id ?? "tc1",
    variables: partial.variables ?? { q: "hello" },
    expectedOutput: partial.expectedOutput,
    gradingCriteria: partial.gradingCriteria,
  };
}

// ---------------------------------------------------------------------------
// exact_match
// ---------------------------------------------------------------------------

describe("exactMatchGrade", () => {
  it("passes when trimmed output equals expectedOutput", () => {
    const result = exactMatchGrade("  hello world  ", tc({ expectedOutput: "hello world" }));
    assert.equal(result.passed, true);
    assert.equal(result.score, 1);
    assert.match(result.reasoning ?? "", /exactly matches/i);
  });

  it("fails on mismatch and includes expected/got snippets", () => {
    const result = exactMatchGrade("foo", tc({ expectedOutput: "bar" }));
    assert.equal(result.passed, false);
    assert.equal(result.score, 0);
    assert.match(result.reasoning ?? "", /Expected: "bar"/);
    assert.match(result.reasoning ?? "", /Got: "foo"/);
  });

  it("fails when expectedOutput is missing", () => {
    const result = exactMatchGrade("anything", tc());
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /No expected output/i);
  });

  it("is whitespace-sensitive inside the string (only outer trim)", () => {
    const result = exactMatchGrade("hello  world", tc({ expectedOutput: "hello world" }));
    assert.equal(result.passed, false);
  });
});

// ---------------------------------------------------------------------------
// string_match
// ---------------------------------------------------------------------------

describe("stringMatchGrade", () => {
  it("passes when all required strings are present (case-insensitive)", () => {
    const config: GradingConfig = {
      type: "string_match",
      requiredStrings: ["Return", "30-day"],
    };
    const result = stringMatchGrade(
      "You may return items within our 30-day window.",
      config
    );
    assert.equal(result.passed, true);
    assert.equal(result.score, 1);
  });

  it("fails when a required string is missing", () => {
    const config: GradingConfig = {
      type: "string_match",
      requiredStrings: ["refund", "receipt"],
    };
    const result = stringMatchGrade("We can process a refund.", config);
    assert.equal(result.passed, false);
    assert.ok((result.score ?? 1) < 1);
    assert.match(result.reasoning ?? "", /Missing required string: "receipt"/);
  });

  it("fails when a forbidden string appears", () => {
    const config: GradingConfig = {
      type: "string_match",
      forbiddenStrings: ["competitor", "lawsuit"],
    };
    const result = stringMatchGrade("Avoid a Lawsuit if possible.", config);
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /forbidden string: "lawsuit"/i);
  });

  it("combines required and forbidden checks for partial scores", () => {
    const config: GradingConfig = {
      type: "string_match",
      requiredStrings: ["alpha", "beta"],
      forbiddenStrings: ["gamma"],
    };
    // has alpha, missing beta, has gamma → 1 of 3 checks pass
    const result = stringMatchGrade("alpha and gamma", config);
    assert.equal(result.passed, false);
    assert.equal(result.score, 1 / 3);
  });

  it("passes with score 1 when no criteria specified", () => {
    const result = stringMatchGrade("anything", { type: "string_match" });
    assert.equal(result.passed, true);
    assert.equal(result.score, 1);
  });
});

// ---------------------------------------------------------------------------
// regex
// ---------------------------------------------------------------------------

describe("regexGrade", () => {
  it("passes when pattern matches", () => {
    const result = regexGrade("Order #ABC-123 shipped", {
      type: "regex",
      pattern: "Order #\\w+-\\d+",
    });
    assert.equal(result.passed, true);
    assert.equal(result.score, 1);
  });

  it("fails when pattern does not match", () => {
    const result = regexGrade("no order id here", {
      type: "regex",
      pattern: "Order #\\d+",
    });
    assert.equal(result.passed, false);
    assert.equal(result.score, 0);
  });

  it("honors flags (case-insensitive)", () => {
    const result = regexGrade("HELLO world", {
      type: "regex",
      pattern: "^hello",
      flags: "i",
    });
    assert.equal(result.passed, true);
  });

  it("returns failure for missing pattern", () => {
    const result = regexGrade("x", { type: "regex" });
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /No regex pattern/i);
  });

  it("returns failure for invalid regex", () => {
    const result = regexGrade("x", { type: "regex", pattern: "(unclosed" });
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /Invalid regex/i);
  });
});

// ---------------------------------------------------------------------------
// gradeOutput / composite / createGrader
// ---------------------------------------------------------------------------

describe("gradeOutput", () => {
  it("dispatches exact_match", async () => {
    const result = await gradeOutput(
      "yes",
      tc({ expectedOutput: "yes" }),
      { type: "exact_match" }
    );
    assert.equal(result.passed, true);
  });

  it("dispatches string_match", async () => {
    const result = await gradeOutput(
      "hello world",
      tc(),
      { type: "string_match", requiredStrings: ["hello"] }
    );
    assert.equal(result.passed, true);
  });

  it("dispatches regex", async () => {
    const result = await gradeOutput(
      "id=42",
      tc(),
      { type: "regex", pattern: "id=\\d+" }
    );
    assert.equal(result.passed, true);
  });

  it("throws when llm grading has no client", async () => {
    await assert.rejects(
      () =>
        gradeOutput("out", tc({ gradingCriteria: "be nice" }), {
          type: "llm",
          rubric: "quality",
        }),
      /requires an Anthropic client/i
    );
  });

  it("composite AND passes only when all graders pass", async () => {
    const config: GradingConfig = {
      type: "composite",
      logic: "and",
      graders: [
        { type: "string_match", requiredStrings: ["hello"] },
        { type: "regex", pattern: "world$" },
      ],
    };
    const pass = await gradeOutput("hello world", tc(), config);
    assert.equal(pass.passed, true);
    assert.ok(pass.score !== undefined);

    const fail = await gradeOutput("hello there", tc(), config);
    assert.equal(fail.passed, false);
    assert.match(fail.reasoning ?? "", /\[Grader 2\]/);
  });

  it("composite OR passes when any grader passes", async () => {
    const config: GradingConfig = {
      type: "composite",
      logic: "or",
      graders: [
        { type: "exact_match" }, // will fail without expectedOutput
        { type: "string_match", requiredStrings: ["ok"] },
      ],
    };
    const result = await gradeOutput("this is ok", tc(), config);
    assert.equal(result.passed, true);
  });

  it("composite applies weights to scored graders", async () => {
    const config: GradingConfig = {
      type: "composite",
      logic: "and",
      weights: [1, 3],
      graders: [
        // score 1
        { type: "string_match", requiredStrings: ["a"] },
        // score 0
        { type: "string_match", requiredStrings: ["missing"] },
      ],
    };
    const result = await gradeOutput("a only", tc(), config);
    assert.equal(result.passed, false);
    // (1*1 + 0*3) / 4 = 0.25
    assert.equal(result.score, 0.25);
  });

  it("composite rejects empty graders list", async () => {
    await assert.rejects(
      () =>
        gradeOutput("x", tc(), {
          type: "composite",
          graders: [],
        }),
      /at least one grader/i
    );
  });

  it("createGrader returns a Grader that grades via config", async () => {
    const grader = createGrader({
      type: "string_match",
      requiredStrings: ["shipped"],
    });
    const result = await grader.grade(
      "Order shipped today",
      tc(),
      { type: "string_match" } // runtime config ignored in favor of closed-over config
    );
    assert.equal(result.passed, true);
  });
});

// ---------------------------------------------------------------------------
// describeGradingConfig
// ---------------------------------------------------------------------------

describe("describeGradingConfig", () => {
  it("describes each grading type", () => {
    assert.match(describeGradingConfig({ type: "exact_match" }), /Exact match/i);
    assert.match(
      describeGradingConfig({
        type: "string_match",
        requiredStrings: ["a"],
        forbiddenStrings: ["b"],
      }),
      /Must contain: a/
    );
    assert.match(
      describeGradingConfig({ type: "regex", pattern: "\\d+" }),
      /Regex match/
    );
    assert.match(
      describeGradingConfig({ type: "llm", rubric: "Be accurate and kind to the user always." }),
      /LLM grading/
    );
    assert.match(
      describeGradingConfig({
        type: "composite",
        logic: "or",
        graders: [{ type: "exact_match" }],
      }),
      /Composite \(or\): 1/
    );
  });
});

// ---------------------------------------------------------------------------
// LLM grader with a mock Anthropic client (no network)
// ---------------------------------------------------------------------------

describe("llmGrade (mocked client)", () => {
  function mockClient(text: string) {
    return {
      messages: {
        create: async () => ({
          content: [{ type: "text" as const, text }],
        }),
      },
    } as unknown as import("@anthropic-ai/sdk").default;
  }

  it("parses score JSON and normalizes against scale", async () => {
    const client = mockClient(
      JSON.stringify({ reasoning: "Clear and correct", score: 5 })
    );
    const result = await llmGrade(
      client,
      "The capital is Paris.",
      tc({ variables: { q: "capital of France?" } }),
      {
        type: "llm",
        rubric: "Answer must be factually correct",
        scale: { min: 1, max: 5 },
      }
    );
    assert.equal(result.passed, true);
    assert.equal(result.score, 1); // (5-1)/(5-1)
    assert.match(result.reasoning ?? "", /Score: 5\/5/);
    assert.match(result.reasoning ?? "", /Clear and correct/);
  });

  it("fails below pass threshold (midpoint of scale)", async () => {
    const client = mockClient(
      JSON.stringify({ reasoning: "Vague", score: 2 })
    );
    const result = await llmGrade(
      client,
      "maybe somewhere",
      tc(),
      { type: "llm", rubric: "Must be precise", scale: { min: 1, max: 5 } }
    );
    // passThreshold = 3; score 2 fails
    assert.equal(result.passed, false);
    assert.ok((result.score ?? 1) < 0.5);
  });

  it("uses testCase.gradingCriteria when rubric omitted", async () => {
    let capturedSystem = "";
    const client = {
      messages: {
        create: async (args: { system: string }) => {
          capturedSystem = args.system;
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({ reasoning: "ok", score: 4 }),
              },
            ],
          };
        },
      },
    } as unknown as import("@anthropic-ai/sdk").default;

    await llmGrade(client, "out", tc({ gradingCriteria: "Mention SLA" }), {
      type: "llm",
    });
    assert.match(capturedSystem, /Mention SLA/);
  });

  it("fails when no rubric or gradingCriteria", async () => {
    const result = await llmGrade(mockClient("{}"), "out", tc(), { type: "llm" });
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /No rubric/i);
  });

  it("fails when model returns non-JSON text", async () => {
    const result = await llmGrade(
      mockClient("I think this is fine, score around 4"),
      "out",
      tc(),
      { type: "llm", rubric: "quality" }
    );
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /Could not parse/i);
  });

  it("fails when model returns no text content", async () => {
    const client = {
      messages: {
        create: async () => ({ content: [{ type: "tool_use" as const }] }),
      },
    } as unknown as import("@anthropic-ai/sdk").default;

    const result = await llmGrade(client, "out", tc(), {
      type: "llm",
      rubric: "quality",
    });
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /No text response/i);
  });

  it("surfaces client errors in reasoning", async () => {
    const client = {
      messages: {
        create: async () => {
          throw new Error("rate limited");
        },
      },
    } as unknown as import("@anthropic-ai/sdk").default;

    const result = await llmGrade(client, "out", tc(), {
      type: "llm",
      rubric: "quality",
    });
    assert.equal(result.passed, false);
    assert.match(result.reasoning ?? "", /rate limited/);
  });

  it("createLlmGrader wraps llmGrade", async () => {
    const grader = createLlmGrader(
      mockClient(JSON.stringify({ reasoning: "good", score: 5 }))
    );
    const result = await grader.grade("out", tc(), {
      type: "llm",
      rubric: "quality",
      scale: { min: 1, max: 5 },
    });
    assert.equal(result.passed, true);
  });

  it("gradeOutput llm path uses provided client", async () => {
    const client = mockClient(
      JSON.stringify({ reasoning: "pass", score: 5 })
    );
    const result = await gradeOutput(
      "solid answer",
      tc(),
      { type: "llm", rubric: "quality", scale: { min: 1, max: 5 } },
      client
    );
    assert.equal(result.passed, true);
  });
});
