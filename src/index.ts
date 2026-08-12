#!/usr/bin/env node

import { Command } from "commander";
import { createPromptCommand } from "./commands/prompt.js";
import { createTestCaseCommand } from "./commands/testcase.js";
import { createEvalCommand } from "./commands/eval.js";
import { createResultsCommand } from "./commands/results.js";

const program = new Command();

program
  .name("gradewell")
  .description("Score and compare Claude prompts with repeatable eval suites")
  .version("0.1.0");

// Register subcommands
program.addCommand(createPromptCommand());
program.addCommand(createTestCaseCommand());
program.addCommand(createEvalCommand());
program.addCommand(createResultsCommand());

// Parse and execute
program.parse();
