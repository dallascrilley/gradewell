import assert from "node:assert/strict";
import { test } from "node:test";

import { SELECTORS, XPATH } from "./selectors.js";

test("userMessageInput includes ProseMirror contenteditable selector", () => {
  assert.match(SELECTORS.userMessageInput, /user-message-0/);
  assert.match(SELECTORS.userMessageInput, /contenteditable/);
});

test("systemPromptInput includes ProseMirror editor selector", () => {
  assert.match(SELECTORS.systemPromptInput, /data-testid=['"]editor['"]/);
});

test("generateTestCaseButton has an XPath fallback by text", () => {
  assert.match(XPATH.generateTestCaseButton, /Generate Test Case/);
});
