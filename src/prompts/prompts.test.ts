import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractVariables,
  substituteVariables,
  validateVariables,
  formatPrompt,
} from "./index.js";
import type { Prompt } from "../types.js";

describe("extractVariables", () => {
  it("extracts unique sorted variable names", () => {
    const vars = extractVariables("Hi {{name}}, from {{company}}. Bye {{name}}.");
    assert.deepEqual(vars, ["company", "name"]);
  });

  it("returns empty array when no variables", () => {
    assert.deepEqual(extractVariables("plain text"), []);
  });

  it("ignores malformed braces", () => {
    assert.deepEqual(extractVariables("{name} {{}} {{not-valid}}"), []);
  });
});

describe("substituteVariables", () => {
  it("replaces known variables", () => {
    const out = substituteVariables("Hello {{name}}", { name: "Ada" });
    assert.equal(out, "Hello Ada");
  });

  it("leaves missing variables as placeholders", () => {
    const out = substituteVariables("Hello {{name}}", {});
    assert.equal(out, "Hello {{name}}");
  });
});

describe("validateVariables", () => {
  it("reports missing keys", () => {
    const result = validateVariables(["a", "b"], { a: "1" });
    assert.equal(result.valid, false);
    assert.deepEqual(result.missing, ["b"]);
  });

  it("passes when all provided", () => {
    const result = validateVariables(["a"], { a: "1", extra: "2" });
    assert.equal(result.valid, true);
    assert.deepEqual(result.missing, []);
  });
});

describe("formatPrompt", () => {
  it("substitutes both system and user messages", () => {
    const prompt: Prompt = {
      id: "p1",
      name: "t",
      version: 1,
      systemPrompt: "You work at {{company}}.",
      userMessage: "{{question}}",
      variables: ["company", "question"],
      model: "claude-3-5-haiku-20241022",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z",
    };
    const formatted = formatPrompt(prompt, {
      company: "Acme",
      question: "Hours?",
    });
    assert.equal(formatted.system, "You work at Acme.");
    assert.equal(formatted.user, "Hours?");
  });
});
