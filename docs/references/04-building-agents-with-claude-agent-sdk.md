# Building agents with the Claude Agent SDK

> Source: https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk
> Published: Sep 29, 2025

> Reference snapshot (2025-12-22): This file mirrors the linked source and may drift over time. Verify against the source for updates.

The Claude Agent SDK is a collection of tools that helps developers build powerful agents on top of Claude Code. This article shares how to get started and best practices from Anthropic's deployments.

## Giving Claude a computer

The key design principle behind Claude Code is that Claude needs the same tools that programmers use daily: finding files, writing and editing files, linting code, running it, debugging, and iterating until code succeeds.

By giving Claude access to the user's computer via the terminal, it has what it needs to write code like programmers do.

This approach also makes Claude effective at non-coding tasks. With access to tools like bash, file editing, and search, Claude can read CSV files, search the web, build visualizations, interpret metrics, and do all sorts of digital work. The core design principle of the Claude Agent SDK is to give your agents a computer, allowing them to work like humans do.

## Creating new types of agents

With the SDK, developers can build:

* **Finance agents**: Understand portfolios and goals, evaluate investments by accessing external APIs and running calculations.
* **Personal assistant agents**: Book travel, manage calendars, schedule appointments, and put together briefs.
* **Customer support agents**: Handle high ambiguity user requests by collecting data, connecting to external APIs, and escalating to humans.
* **Deep research agents**: Conduct comprehensive research across document collections by searching, analyzing, synthesizing, and cross-referencing.

## Building your agent loop

Claude typically operates in a feedback loop: **gather context → take action → verify work → repeat**.

### Gather context

#### Agentic search and the file system

The file system represents information that could be pulled into the model's context. Claude uses bash scripts like `grep` and `tail` to decide how to load large files. The folder structure becomes a form of context engineering.

#### Semantic search

Semantic search is usually faster than agentic search but less accurate and harder to maintain. It involves chunking context, embedding as vectors, and searching by concept. Start with agentic search and add semantic search only if you need faster results.

#### Subagents

The Claude Agent SDK supports subagents by default. They enable:
- Parallelization: Multiple subagents work on different tasks simultaneously
- Context management: Subagents use isolated context and return only relevant information

This is ideal for tasks requiring sifting through large amounts of information.

#### Compaction

When agents run for long periods, context maintenance becomes critical. The SDK's compact feature automatically summarizes previous messages as the context limit approaches.

### Take action

#### Tools

Tools are the primary building blocks of agent execution. They should be the primary actions you want your agent to take and enable agents to subdivide and solve tasks like humans would.

Learn how to make custom tools in the Claude Agent SDK documentation.

#### Bash & scripts

Bash is useful as a general-purpose tool allowing flexible work with a computer. Agents can write code to download files, convert formats, and search content.

#### Code generation

The Claude Agent SDK excels at code generation. Code is precise, composable, and infinitely reusable, making it ideal for complex operations. Recent file creation in Claude.AI relies entirely on code generation for Excel, PowerPoint, and Word documents.

#### MCPs (Model Context Protocol)

MCP provides standardized integrations to external services, handling authentication and API calls automatically. Connect to Slack, GitHub, Google Drive, or Asana without custom integration code or OAuth management.

The growing MCP ecosystem means you can quickly add new capabilities as pre-built integrations become available.

### Verify your work

Agents that check and improve their own output are fundamentally more reliable. They catch mistakes before they compound, self-correct when they drift, and improve through iteration.

#### Defining rules

Provide clearly defined rules for output, then explain which rules failed. Code linting is excellent rules-based feedback. Better to generate TypeScript and lint it than pure JavaScript for multiple feedback layers.

#### Visual feedback

For visual tasks like UI generation, visual feedback via screenshots can help. Examples include:
- **Layout**: Are elements positioned correctly?
- **Styling**: Do colors and fonts appear as intended?
- **Content hierarchy**: Is information presented with proper emphasis?
- **Responsiveness**: Does it look broken or cramped?

#### LLM as a judge

Have another language model judge the output based on fuzzy rules. This is generally less robust and has latency tradeoffs, but can help when any performance boost is worth the cost.

## Testing and improving your agent

After going through the agent loop multiple times, test and ensure your agent is well-equipped. The best way to improve is to examine output carefully, especially failures, and ask: does it have the right tools for the job?

Key questions:
* If misunderstanding occurs, can you alter search APIs to help it find needed information?
* If tasks fail repeatedly, can you add formal rules to identify and fix failures?
* If errors can't be fixed, can you provide more useful or creative tools?
* If performance varies with new features, build a representative test set for programmatic evaluations.

## Getting started

The Claude Agent SDK makes building autonomous agents easier by giving Claude access to a computer where it can write files, run commands, and iterate on work.

You can get started with the Claude Agent SDK today. For developers already building on the SDK, follow the migration guide to upgrade to the latest version.

---

**Written by** Thariq Shihipar with notes and editing from Molly Vorwerck, Suzanne Wang, Alex Isken, Cat Wu, Keir Bradwell, Alexander Bricken & Ashwin Bhat.
