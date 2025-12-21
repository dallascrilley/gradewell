<objective>
Build a TypeScript framework for creating and testing prompt evaluations that integrates with the Anthropic API. This framework will be the foundation for an LLM-agent-managed prompt engineering workflow.

The framework should be simple enough for an LLM agent to operate programmatically while being powerful enough for comprehensive prompt evaluation.
</objective>

<context>
This is a reusable framework for ongoing prompt engineering work. An LLM agent (or another agent managing this one) will input test cases and prompts to the script.

Key Anthropic Workbench concepts to support:
- Prompts with dynamic variables using `{{variable}}` syntax
- Test cases: sets of variable values to test prompts against
- Grading: code-based (exact match, string match) and LLM-based evaluation
- Multiple prompt versions for A/B comparison

Reference files for context:
@docs/01-develop-tests.md - Eval design principles and grading methods
@docs/02-eval-tool.md - Workbench evaluation tool features
</context>

<requirements>
## Project Structure
Create a minimal TypeScript project with:
- `src/index.ts` - Main entry point and CLI
- `src/types.ts` - Core type definitions
- `src/eval-runner.ts` - Evaluation execution engine
- `src/graders/` - Grading implementations (code-based + LLM-based)
- `src/generators/` - Test case generation (template + LLM-generated)
- `src/storage/` - JSON file-based storage for evals, results, prompts
- `evals/` - Directory for storing evaluation definitions
- `results/` - Directory for storing evaluation results

## Core Types
```typescript
interface Prompt {
  id: string;
  name: string;
  version: number;
  systemPrompt: string;
  userMessage: string;
  variables: string[]; // extracted from {{variable}} syntax
  model: string;
  createdAt: Date;
}

interface TestCase {
  id: string;
  variables: Record<string, string>;
  expectedOutput?: string; // for exact match grading
  gradingCriteria?: string; // for LLM grading
}

interface EvalSuite {
  id: string;
  name: string;
  promptId: string;
  testCases: TestCase[];
  gradingConfig: GradingConfig;
}

interface GradingConfig {
  type: 'exact_match' | 'string_match' | 'llm' | 'composite';
  // For string_match
  requiredStrings?: string[];
  forbiddenStrings?: string[];
  // For LLM grading
  rubric?: string;
  scale?: { min: number; max: number };
  // For composite (multiple graders)
  graders?: GradingConfig[];
}

interface EvalResult {
  evalSuiteId: string;
  promptVersion: number;
  timestamp: Date;
  results: TestCaseResult[];
  summary: {
    passed: number;
    failed: number;
    averageScore?: number;
  };
}
```

## Core Features

### 1. Prompt Management
- Parse prompts to extract `{{variable}}` placeholders
- Version prompts automatically on changes
- Store prompts as JSON files in `evals/prompts/`

### 2. Test Case Generation
Support both methods:
- **Template-based**: Load from JSON/YAML files
- **LLM-generated**: Use Claude to generate test cases from a description
  - Input: prompt + description of desired test coverage
  - Output: array of TestCase objects
  - Use Claude 3.5 Sonnet for cost-effective generation

### 3. Grading System
Implement a composable grading system:

**Code-based graders:**
- `exactMatch`: output === expectedOutput
- `stringMatch`: check for required/forbidden substrings
- `regex`: match against patterns
- `jsonSchema`: validate JSON structure

**LLM-based grader:**
- Send output + rubric to Claude for scoring
- Support 1-5 scale or pass/fail
- Include reasoning in results
- Follow Anthropic's recommendation: ask LLM to reason first, then score

**Composite grader:**
- Combine multiple graders with AND/OR logic
- Weight different graders for final score

### 4. Eval Execution Engine
- Run prompts against test cases via Anthropic API
- Parallel execution with rate limiting (respect API limits)
- Capture: response, latency, token usage, cost estimate
- Store results incrementally (don't lose data on failure)

### 5. Results & Comparison
- Store results as JSON with timestamps
- Compare results across prompt versions
- Generate summary statistics
- Export to CSV for external analysis

## CLI Interface
Simple commands for agent interaction:

```bash
# Create/manage prompts
npx tsx src/index.ts prompt create --name "my-prompt" --system "..." --message "..."
npx tsx src/index.ts prompt list
npx tsx src/index.ts prompt show <id>

# Generate test cases
npx tsx src/index.ts testcase generate --prompt-id <id> --description "edge cases for..."
npx tsx src/index.ts testcase add --prompt-id <id> --file ./cases.json
npx tsx src/index.ts testcase list --prompt-id <id>

# Run evaluations
npx tsx src/index.ts eval run --suite-id <id>
npx tsx src/index.ts eval compare --suite-id <id> --versions 1,2,3

# Export results
npx tsx src/index.ts results export --suite-id <id> --format csv
```

## Agent-Friendly Design
- All operations should be executable via CLI with JSON output (`--json` flag)
- Idempotent operations where possible
- Clear error messages with actionable suggestions
- Support for stdin input for large prompts/test cases
</requirements>

<implementation>
## Tech Stack
- TypeScript 5.x with strict mode
- Anthropic SDK (`@anthropic-ai/sdk`)
- Commander.js for CLI
- Zod for runtime validation
- No heavy frameworks - keep it simple and readable

## Environment
Require `ANTHROPIC_API_KEY` in environment. Validate at startup with clear error if missing.

## File Storage Pattern
Use simple JSON files for now (no database):
```
evals/
  prompts/
    {id}.json
  suites/
    {id}.json
results/
  {suite-id}/
    {timestamp}.json
```

## Rate Limiting
Implement simple rate limiting:
- Max 5 concurrent API calls
- Exponential backoff on 429 errors
- Log rate limit warnings

## Error Handling
- Wrap all API calls in try/catch
- Store partial results on failure
- Return structured errors with codes
</implementation>

<output>
Create all files with proper TypeScript types. Use relative paths from project root:
- `./package.json` - Dependencies and scripts
- `./tsconfig.json` - TypeScript config
- `./src/**/*.ts` - All source files as specified
- `./.env.example` - Required environment variables
- `./README.md` - Usage instructions for agents

Initialize with: `pnpm install`
</output>

<verification>
Before declaring complete:
1. Run `pnpm install` - should complete without errors
2. Run `pnpm typecheck` - should pass with no errors
3. Run `pnpm build` - should compile successfully
4. Test CLI help: `npx tsx src/index.ts --help` - should show commands
5. Test with mock: Create a simple prompt and verify it saves correctly
</verification>

<success_criteria>
- TypeScript compiles with no errors in strict mode
- CLI responds to all documented commands
- Can create a prompt, generate test cases, and run an eval end-to-end
- Results are stored and retrievable
- Code is simple enough for an LLM agent to understand and modify
</success_criteria>
