# E2E Demo Recordings (J4-J6) - Extracted Selectors and Notes

Purpose: capture stable selectors and UI observations from J4-J6 DevTools recordings to harden the Workbench automation.

Sources:
- recordings/J4 - Generation completion (Continue enabled -> click)
- recordings/J5 - Prompt fields populated (ProseMirror content)
- recordings/J6 - Evaluate tab + generate test case

## J4 - Generation completion (Continue enabled -> click)

Goal: complete the Generate Prompt flow after clicking Generate in the modal.

Observed selectors:
- Generate Prompt button (entry point):
  - aria: "Generate Prompt"
  - text: "Generate Prompt"
  - css fallback: div.border-0\.5 > div > div:nth-of-type(1) button
- Modal input (description):
  - aria: "Describe your task..."
  - id fallback: #3 (unstable; avoid if possible)
- Modal Generate button:
  - aria: "Generate"
  - css fallback: form:nth-of-type(1) > div.flex > div > button
- Modal Continue button:
  - aria: "Continue"
  - css fallback: form:nth-of-type(3) button.transition-transform

Notes:
- The flow in the recording: click Generate Prompt -> fill description -> click Generate -> click Continue.
- Prefer aria/text selectors. Avoid the long XPath recorded by the browser export.

## J5 - Prompt fields populated (ProseMirror content)

Goal: read the generated prompt contents after the modal closes.

Key UI fact:
- The Workbench editor is ProseMirror (contenteditable div), not a textarea.
- Therefore, reading .value from a textarea will fail; read textContent/innerText from the contenteditable node.

Observed selectors:
- System prompt open (if collapsed):
  - aria: "Click to open system prompt"
- Editor root:
  - [data-testid="editor"] > div (role="textbox", contenteditable)
- User message editor (scoped to user card):
  - div.overflow-x-visible > div.border-0\.5 [data-testid='editor'] > div

Notes:
- The recording includes edits inside both system and user editors.
- The stable anchor is [data-testid="editor"]; scope it by the system/user container to avoid ambiguity.

## J6 - Evaluate tab + generate test case

Goal: enter Evaluate, fill variables, generate a test case, and run it.

Observed selectors:
- Run buttons:
  - [data-testid='run-button'] (aria "Run \u2318 + \u23ce" in recording)
  - [data-testid='run-all-button']
- Variable input:
  - [data-testid='variable-input']
- Variable pill (inside prompt editor):
  - div.items-start button > div
  - xpath fallback: //*[@data-testid="editor"]/div/p[7]/button/div
- Generate test case button (Evaluate panel):
  - aria: "Generate"
  - css fallback: form > div.border-border-300 button.font-base-bold

Evaluate tab selector status:
- No explicit "Evaluate" selector captured in this recording.
- Clicks appear on:
  - div.pt-5 button > div > span
  - div.bg-bg-200 span
  These are likely tab controls but are not stable enough on their own.

Important behavior observed:
- The recording includes text: "Important: need dynamic variable or evaluate tab will not be available to click."
- This suggests the Evaluate tab may be disabled unless the prompt includes at least one variable.

## Actionable guidance for automation

- Read prompt contents from ProseMirror contenteditable nodes.
- Prefer aria/text selectors for modal buttons (Generate, Continue).
- Use data-testid for run and variable input controls.
- Record a cleaner Evaluate tab selector in future sessions (explicit aria/text or data-testid).

## Open items (waiting on more recordings)

- J7: Run evaluation selectors and output cells
- J8: Grade selector details
- J9: Versioning selectors
- J10: Compare view selectors
