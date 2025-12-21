<objective>
Add Puppeteer-based browser automation to the eval framework for interacting with the Anthropic Workbench UI at https://platform.claude.com/workbench/.

This enables features not available via API: the "Generate Prompt" tool, visual eval comparison, and result exports.
</objective>

<context>
This builds on the core eval framework from prompt 001. The Puppeteer layer automates the Workbench UI for:
1. Creating prompts with the UI's "Generate Prompt" feature (Claude-powered prompt generation)
2. Creating and running evaluations through the UI
3. Exporting results and comparisons

The user has a screen recording showing the workflow:
@/Users/dallascrilley/Code/claude-anthropic-workbench/Anthropic prompt evals Workbench - create initial eval.js

Reference the existing framework structure in `./src/` for integration patterns.
</context>

<requirements>
## New Files
- `src/browser/index.ts` - Puppeteer browser management
- `src/browser/workbench.ts` - Workbench page interactions
- `src/browser/auth.ts` - Authentication handling
- `src/browser/selectors.ts` - UI element selectors (centralized for maintenance)

## Browser Management

### Session Handling
- Launch Chromium in headed mode by default (for debugging), headless optional
- Persist browser session/cookies to avoid repeated logins
- Store session in `~/.claude-eval-session/` or configurable path
- Detect session expiry and prompt for re-auth

### Authentication
The Workbench requires Anthropic Console login:
- Check if existing session is valid
- If not, open login page and wait for user to authenticate
- Store session cookies after successful login
- Support `--headless` mode once authenticated

## Workbench Automation

### 1. Generate Prompt (UI Feature)
Automate the "Generate Prompt" modal:
```typescript
interface GeneratePromptOptions {
  taskDescription: string;
  // The UI generates a prompt from this description
}

async function generatePromptViaUI(
  page: Page,
  options: GeneratePromptOptions
): Promise<{
  systemPrompt: string;
  userMessage: string;
  variables: string[];
}>
```

Steps:
1. Navigate to Workbench
2. Click "Generate Prompt" button
3. Enter task description in modal
4. Wait for Claude to generate prompt
5. Extract generated system prompt, user message, and variables
6. Save to local framework storage

### 2. Create Evaluation Suite
Automate eval creation in the UI:
```typescript
interface CreateEvalOptions {
  promptId: string; // local framework prompt ID
  testCases: TestCase[];
}

async function createEvalViaUI(
  page: Page,
  options: CreateEvalOptions
): Promise<string> // returns Workbench eval ID
```

Steps:
1. Navigate to Evaluate tab
2. For each test case:
   - Click "+ Add Row"
   - Fill in variable values
3. Optionally use "Generate Test Case" for additional cases
4. Capture the eval suite ID from URL

### 3. Run Evaluation
```typescript
async function runEvalViaUI(
  page: Page,
  evalId: string
): Promise<void>
```

Steps:
1. Navigate to eval suite
2. Click "Run" to execute all test cases
3. Wait for completion (poll for results)
4. Capture results from UI

### 4. Export Results
```typescript
interface ExportOptions {
  format: 'csv' | 'json';
  includeResponses: boolean;
}

async function exportResultsViaUI(
  page: Page,
  evalId: string,
  options: ExportOptions
): Promise<string> // returns file path
```

Steps:
1. Navigate to results view
2. Click export button
3. Select format
4. Save downloaded file to `./results/exports/`

### 5. Compare Prompt Versions
```typescript
async function compareVersionsViaUI(
  page: Page,
  evalId: string,
  versions: number[]
): Promise<{
  screenshot: string; // path to comparison screenshot
  metrics: ComparisonMetrics;
}>
```

Capture side-by-side comparison view as screenshot for human review.

## CLI Integration
Add browser commands to existing CLI:

```bash
# Authentication
npx tsx src/index.ts browser login
npx tsx src/index.ts browser status  # check session validity

# Generate prompt via UI
npx tsx src/index.ts browser generate-prompt --description "..."

# Sync local eval to Workbench UI
npx tsx src/index.ts browser sync-eval --suite-id <id>

# Run eval in Workbench
npx tsx src/index.ts browser run-eval --suite-id <id>

# Export from Workbench
npx tsx src/index.ts browser export --suite-id <id> --format csv

# Take comparison screenshot
npx tsx src/index.ts browser compare --suite-id <id> --versions 1,2
```

## Robustness Requirements
- Retry failed interactions up to 3 times
- Take debug screenshots on failure (save to `./debug/`)
- Log all browser actions for debugging
- Handle slow page loads gracefully (configurable timeouts)
- Detect and report UI changes that break selectors
</requirements>

<implementation>
## Dependencies
Add to package.json:
- `puppeteer` - Browser automation
- `puppeteer-extra` + `puppeteer-extra-plugin-stealth` - Avoid detection

## Selector Strategy
Prefer stable selectors in this order:
1. `data-testid` attributes (if Anthropic adds them)
2. Unique `id` attributes
3. Semantic selectors (`button[type="submit"]`)
4. Text content (last resort, use `page.getByText()` pattern)

Centralize all selectors in `selectors.ts` for easy updates when UI changes.

## Page Object Pattern
Use page objects for cleaner code:
```typescript
class WorkbenchPage {
  constructor(private page: Page) {}

  async navigateToEvaluate() { ... }
  async clickGeneratePrompt() { ... }
  async fillVariable(name: string, value: string) { ... }
}
```

## Error Screenshots
On any error, capture:
- Full page screenshot
- Console logs
- Network request that failed (if applicable)

Save to `./debug/{timestamp}-{action}/`
</implementation>

<output>
Modify/create files:
- `./package.json` - Add Puppeteer dependencies
- `./src/browser/**/*.ts` - All browser automation code
- `./src/index.ts` - Add browser commands to CLI
- `./README.md` - Update with browser automation docs
</output>

<verification>
Before declaring complete:
1. Run `pnpm install` - new dependencies install correctly
2. Run `pnpm typecheck` - no type errors
3. Run `npx tsx src/index.ts browser login` - opens browser, can authenticate
4. Run `npx tsx src/index.ts browser status` - reports session status
5. Test generate-prompt flow end-to-end (may need headed mode)
</verification>

<success_criteria>
- Browser launches and can authenticate with Workbench
- Session persists between runs
- Generate Prompt workflow captures generated content
- Eval sync creates test cases in Workbench UI
- Export downloads results to local filesystem
- Debug screenshots capture failures for troubleshooting
- All new CLI commands respond correctly
</success_criteria>
