# Using the Evaluation Tool

> Source: https://platform.claude.com/docs/en/test-and-evaluate/eval-tool

> Reference snapshot (2025-12-22): This file mirrors the linked source and may drift over time. Verify against the source for updates.

The Claude Console features an **Evaluation tool** that allows you to test your prompts under various scenarios.

## Accessing the Evaluate Feature

To get started with the Evaluation tool:

1. Open the Claude Console and navigate to the prompt editor.
2. After composing your prompt, look for the 'Evaluate' tab at the top of the screen.

> Ensure your prompt includes at least 1-2 dynamic variables using the double brace syntax: `{{variable}}`. This is required for creating eval test sets.

## Generating Prompts

The Console offers a built-in prompt generator powered by Claude Opus 4.1:

1. **Click 'Generate Prompt'** - Opens a modal to enter your task information.
2. **Describe your task** - Provide as much detail as desired. The more context, the better Claude can tailor the prompt.
3. **Generate your prompt** - Claude generates a high quality prompt that you can further refine using the Evaluation screen.

This feature makes it easier to create prompts with the appropriate variable syntax for evaluation.

## Creating Test Cases

When you access the Evaluation screen, you have several options to create test cases:

1. Click the '+ Add Row' button at the bottom left to manually add a case.
2. Use the 'Generate Test Case' feature to have Claude automatically generate test cases for you.
3. Import test cases from a CSV file.

To use the 'Generate Test Case' feature:

1. **Click on 'Generate Test Case'** - Claude generates test cases one row at a time.
2. **Edit generation logic (optional)** - Click the dropdown to customize test case generation.

Editing this allows you to customize and fine tune the test cases that Claude generates.

> If you update your original prompt text, you can re-run the entire eval suite against the new prompt to see how changes affect performance.

## Tips for Effective Evaluation

### Prompt Structure for Evaluation

Use the 'Generate a prompt' helper tool in the Console to quickly create prompts with the appropriate variable syntax for evaluation.

## Understanding and comparing results

The Evaluation tool offers several features to help you refine your prompts:

1. **Side-by-side comparison**: Compare outputs of two or more prompts to see the impact of your changes.
2. **Quality grading**: Grade response quality on a 5-point scale.
3. **Prompt versioning**: Create new versions and re-run test suites to iterate and improve results.

By reviewing results and comparing prompt versions, you can spot patterns and make informed adjustments more efficiently.
