# Building Effective Agents

> Source: https://www.anthropic.com/research/building-effective-agents
> Published: Dec 19, 2024

> Reference snapshot (2025-12-22): This file mirrors the linked source and may drift over time. Verify against the source for updates.

Over the past year, Anthropic has worked with dozens of teams building LLM agents across industries. Consistently, the most successful implementations use simple, composable patterns rather than complex frameworks.

## What are agents?

At Anthropic, we categorize agentic systems but draw an important architectural distinction:

* **Workflows**: Systems where LLMs and tools are orchestrated through predefined code paths.
* **Agents**: Systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks.

## When (and when not) to use agents

When building with LLMs, find the simplest solution possible and only increase complexity when needed. Agentic systems often trade latency and cost for better task performance. Consider when this tradeoff makes sense.

When more complexity is warranted, workflows offer predictability for well-defined tasks, whereas agents are better when flexibility and model-driven decision-making are needed at scale. For many applications, optimizing single LLM calls with retrieval and in-context examples is usually enough.

## When and how to use frameworks

Frameworks like the Claude Agent SDK, Strands Agents SDK, Rivet, and Vellum simplify standard tasks like calling LLMs, defining tools, and chaining calls. However, they often create abstraction layers obscuring prompts and responses, making debugging harder.

Start by using LLM APIs directly—many patterns work in a few lines of code. If using a framework, ensure you understand the underlying code. Incorrect assumptions are a common source of customer error.

## Building blocks, workflows, and agents

### Building block: The augmented LLM

The basic building block is an LLM enhanced with retrieval, tools, and memory. Current models actively use these capabilities by generating search queries, selecting appropriate tools, and determining what information to retain.

Focus on two aspects: tailoring capabilities to your specific use case and ensuring an easy, well-documented interface for your LLM.

### Workflow: Prompt chaining

Decomposes a task into sequential steps where each LLM call processes the previous output. Add programmatic checks at intermediate steps to ensure the process stays on track.

**When to use**: Ideal when tasks decompose into fixed subtasks. Trade off latency for higher accuracy.

**Examples**:
* Generate marketing copy, then translate into another language
* Write document outline, verify it meets criteria, then write full document

### Workflow: Routing

Classifies input and directs it to specialized followup tasks. Enables separation of concerns and more specialized prompts.

**When to use**: Works well for complex tasks with distinct categories better handled separately.

**Examples**:
* Direct different customer service query types to different processes
* Route easy questions to smaller models and hard questions to capable models for optimization

### Workflow: Parallelization

LLMs work simultaneously on a task with outputs aggregated programmatically. Two variations:

* **Sectioning**: Break a task into independent subtasks run in parallel
* **Voting**: Run the same task multiple times for diverse outputs

**When to use**: Effective when subtasks can parallelize for speed or multiple perspectives are needed.

**Examples**:
* **Sectioning**: One model processes queries, another screens for inappropriate content
* **Voting**: Multiple prompts review code for vulnerabilities; multiple evaluators assess content

### Workflow: Orchestrator-workers

A central LLM dynamically breaks down tasks, delegates to worker LLMs, and synthesizes results.

**When to use**: For complex tasks where you can't predict subtasks needed. Flexibility is the key difference from parallelization.

**Examples**:
* Coding products making complex changes across multiple files
* Search tasks gathering and analyzing information from multiple sources

### Workflow: Evaluator-optimizer

One LLM generates a response while another provides evaluation and feedback in a loop.

**When to use**: Effective when clear evaluation criteria exist and iterative refinement provides measurable value.

**Examples**:
* Literary translation with nuanced feedback
* Complex search tasks requiring multiple rounds of analysis

### Agents

Agents are emerging in production as LLMs mature in key capabilities: understanding complex inputs, engaging in reasoning and planning, using tools reliably, and recovering from errors.

Agents begin with a command or discussion with the user. Once the task is clear, they plan and operate independently, potentially returning for further information or judgment. During execution, agents must gain "ground truth" from the environment (tool results, code execution) to assess progress.

Agents can handle sophisticated tasks, but implementation is often straightforward—typically just LLMs using tools based on environmental feedback in a loop.

**When to use**: For open-ended problems where steps can't be predicted and you can't hardcode a fixed path. Requires some level of trust in the LLM's decision-making.

**Caution**: Agents have higher costs and potential for compounding errors. Recommend extensive testing in sandboxed environments with appropriate guardrails.

**Examples**:
* Coding agents solving GitHub issues
* Computer use reference implementations

## Core principles for implementation

1. Maintain **simplicity** in your agent's design
2. Prioritize **transparency** by explicitly showing planning steps
3. Carefully craft your agent-computer interface (ACI) through thorough tool documentation and testing

Frameworks can help get started quickly, but reduce abstraction layers as you move to production. By following these principles, you can create agents that are powerful, reliable, maintainable, and trusted.

---

## Appendix 1: Agents in practice

Two particularly promising applications demonstrate practical value:

### Customer support

Combines familiar chatbot interfaces with enhanced capabilities through tool integration. Natural fit for open-ended agents because:
* Support interactions follow conversation flow while requiring external information and actions
* Tools integrate to pull customer data, order history, and knowledge base articles
* Actions like issuing refunds can be handled programmatically
* Success is clearly measured through user-defined resolutions

### Coding agents

Software development shows remarkable potential. Agents are particularly effective because:
* Code solutions are verifiable through automated tests
* Agents iterate using test results as feedback
* Problem space is well-defined and structured
* Output quality is measurable objectively

Anthropic's agents can now solve real GitHub issues in SWE-bench Verified based on PR descriptions. However, automated testing verifies functionality while human review ensures solutions align with broader requirements.

---

## Appendix 2: Prompt engineering your tools

Tools enable Claude to interact with external services and APIs. Tool definitions deserve as much prompt engineering attention as overall prompts.

### Format considerations

Often several ways specify the same action. Some formats are much easier for LLMs to write:
* Give the model enough tokens to "think" before writing itself into a corner
* Keep format close to what naturally occurs in internet text
* Avoid formatting overhead like counting thousands of code lines

### Agent-Computer Interface (ACI) best practices

Invest in creating good ACIs like investing in human-computer interfaces:

* **Clarity**: Is it obvious how to use the tool? A good definition includes example usage, edge cases, input format requirements, and clear boundaries from other tools.
* **Parameter naming**: Change names and descriptions to make things obvious. Think like writing great docstrings for junior developers.
* **Testing**: Run many example inputs to see model mistakes and iterate.
* **Poka-yoke**: Change arguments to make mistakes harder.

Example: While building the SWE-bench agent, Anthropic found the model made mistakes with tools using relative filepaths. They changed the tool to always require absolute filepaths—and the model used this method flawlessly.

---

**Written by** Erik Schluntz and Barry Zhang. This work draws on experiences building agents at Anthropic and insights shared by customers.
