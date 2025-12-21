#!/usr/bin/env node

import { Command } from "commander";
import { createPromptCommand } from "./commands/prompt.js";
import { createTestCaseCommand } from "./commands/testcase.js";
import { createEvalCommand } from "./commands/eval.js";
import { createResultsCommand } from "./commands/results.js";
import { createBrowserCommand } from "./commands/browser.js";

const program = new Command();

program
  .name("workbench-eval")
  .description("Anthropic Workbench Evaluation Framework")
  .version("1.0.0");

// Register subcommands
program.addCommand(createPromptCommand());
program.addCommand(createTestCaseCommand());
program.addCommand(createEvalCommand());
program.addCommand(createResultsCommand());
program.addCommand(createBrowserCommand());

// Parse and execute
program.parse();
