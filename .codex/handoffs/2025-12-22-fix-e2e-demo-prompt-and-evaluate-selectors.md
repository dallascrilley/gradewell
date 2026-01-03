# Fix E2E Demo Prompt + Evaluate Selectors

<analysis>
Chronological recap: We were working on the browser e2e-demo flow. The main blocker was prompt generation timing out even when the UI showed generated content. I added ProseMirror-aware selectors and changed prompt extraction to read from contenteditable nodes (not textarea values), plus a helper to pick the first non-empty match. This fixed the prompt-generation timeout; an e2e run reached Evaluate and logged “Generated prompt with 1 variables.” Next, e2e failed to generate test cases due to missing selector [data-testid="generate-test-case"]. I inspected debug screenshots and HTML. The Evaluate page shows a “Generate Test Case” button without data-testid; I added an XPath fallback by visible text and wired generateTestCase to use it. I also wrote selector tests to lock in ProseMirror selectors and the new XPath fallback. Ran quality gates in order, committed and pushed to branch e2e-demo-prompt-wait.

Open items: The Evaluate tab selector remains weak (still generic), but the flow now reaches Evaluate. The versioning step failed to find the “Create version” selector (warning logged). We still need recordings J7–J10 and to update selectors/logic for Evaluate, grading, versioning, compare view. Untracked recordings/ and @AGENTS.md remain. Debug artifacts exist under debug/.
</analysis>

<plan>
# Session Handoff Plan

## 1. Primary Request and Intent
- Recap what has been done, where we are now, and what remains in the front-end/e2e testing plan.
- Continue to stabilize the Workbench e2e-demo flow with correct selectors and robust waits, using recordings as source-of-truth for UI selectors.

## 2. Key Technical Concepts
- Puppeteer-based browser automation.
- ProseMirror contenteditable editors (not textarea inputs).
- Selector robustness (data-testid, aria/text, XPath fallbacks).
- Condition-based waits via waitForCondition.
- E2E demo flow: Prompt -> Evaluate -> Run -> Grade -> Version -> Compare.

## 3. Files and Code Sections
### src/browser/selectors.ts
- **Why important**: Central selector map used by automation.
- **Changes made**: Added ProseMirror contenteditable selectors for system/user prompts; added XPath for “Generate Test Case.”
- **Snippet**:
```ts
systemPromptInput: '[data-testid="system-prompt-input"], textarea[placeholder*="system"], div.overflow-x-visible > div.relative [data-testid="editor"] > div[contenteditable="true"]',
userMessageInput: '[data-testid="user-message-input"], textarea[placeholder*="user"], [data-testid="user-message-0"] [data-testid="editor"] > div[contenteditable="true"], div.overflow-x-visible > div.border-0\\.5 [data-testid="editor"] > div[contenteditable="true"]',

export const XPATH = {
  ...,
  generateTestCaseButton: '//button[normalize-space()="Generate Test Case"]',
} as const;
```

### src/browser/workbench.ts
- **Why important**: Implements navigation and UI automation behavior.
- **Changes made**:
  - getTextContent now reads all matching nodes and returns first non-empty value (fixes ProseMirror extraction).
  - generateTestCase now falls back to XPath “Generate Test Case” when data-testid selector fails.
- **Snippet**:
```ts
import { selectFirstNonEmptyValue, waitForCondition } from "./utils.js";

private async getTextContent(selector: string): Promise<string> {
  const page = await this.getPage();
  const values = await page.evaluate((selectorText) => {
    const nodes = Array.from(document.querySelectorAll(selectorText));
    return nodes.map((node) => {
      if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
        return node.value;
      }
      return node.textContent ?? "";
    });
  }, selector);
  return selectFirstNonEmptyValue(values);
}

async generateTestCase(): Promise<TestCaseRow> {
  const page = await this.getPage();
  try {
    await page.waitForSelector(SELECTORS.generateTestCaseButton, { timeout: TIMEOUTS.short });
    await page.click(SELECTORS.generateTestCaseButton);
  } catch {
    const generateXPath = XPATH.generateTestCaseButton;
    await page.waitForSelector(`::-p-xpath(${generateXPath})`, { timeout: TIMEOUTS.medium });
    await page.click(`::-p-xpath(${generateXPath})`);
  }
  ...
}
```

### src/browser/utils.ts
- **Why important**: Shared helper logic for waits and extraction.
- **Changes made**: Added selectFirstNonEmptyValue helper used by Workbench prompt extraction.
- **Snippet**:
```ts
export function selectFirstNonEmptyValue(values: string[]): string {
  for (const value of values) {
    if (value.trim().length > 0) return value;
  }
  return "";
}
```

### src/browser/utils.test.ts
- **Why important**: Ensures helper logic behaves as expected.
- **Changes made**: Tests for selectFirstNonEmptyValue.

### src/browser/selectors.test.ts (new)
- **Why important**: Locks in selector expectations for ProseMirror and XPath fallbacks.
- **Changes made**: Tests for ProseMirror selectors and generateTestCase XPath.

### docs/e2e-demo-recordings-j4-j6.md
- **Why important**: Captures extracted selectors from recordings J4–J6.
- **Changes made**: New doc summarizing reliable selectors and UI notes.

## 4. Problem Solving
- Solved: prompt generation timing out after modal closed. Root cause: automation read textarea values while UI uses ProseMirror contenteditable nodes. Fixed with ProseMirror selectors + first non-empty extraction.
- Solved: Evaluate “Generate Test Case” button missing data-testid. Added XPath fallback by visible text.
- Remaining: Evaluate tab selector still generic; versioning selector fails; grading/compare selectors pending.

## 5. Pending Tasks
- Capture and incorporate J7–J10 recordings (Run eval, grading, versioning, compare).
- Update Evaluate tab selector (currently generic), use recording-derived stable selector.
- Fix versioning selector (warning: create version button not found).
- Validate end-to-end flow with new selectors; rerun e2e demo after updates.

## 6. Current Work
- Last run: `node dist/index.js browser e2e-demo -d "A helpful assistant" -c 2`.
  - Prompt generation succeeded; reached Evaluate.
  - Test case generation failed before fix; after fix not yet rerun.
- Debug artifacts created (latest) under `debug/2025-12-22T13-18-19-743Z-e2e-demo-03-testcases-generated/` showing Evaluate UI and “Generate Test Case” button without data-testid.
- Branch: `e2e-demo-prompt-wait` (pushed).
- Latest commits on branch:
  - `docs: capture j4-j6 recording selectors` (1195c6e)
  - `fix(browser): read generated prompt from ProseMirror` (3cba980)
  - `fix(browser): fall back to Generate Test Case button text` (a6b6924)

## 7. Optional Next Step
- Rerun the e2e demo to confirm Generate Test Case now works, then use J7–J10 recordings to update Evaluate/grade/version/compare selectors.
</plan>
