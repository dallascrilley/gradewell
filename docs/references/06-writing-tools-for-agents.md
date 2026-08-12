# Writing effective tools for AI agents—using AI agents

> Source: https://www.anthropic.com/engineering/writing-tools-for-agents
> Published: 2025

> Reference snapshot (2025-12-22): This file mirrors the linked source and may drift over time. Verify against the source for updates.

The Model Context Protocol (MCP) can empower LLM agents with potentially hundreds of tools. This post describes effective techniques for improving tool performance in agentic AI systems.

## What is a tool?

In traditional software, deterministic systems produce the same output for identical inputs. Non-deterministic systems like agents generate varied responses even with the same conditions.

Traditional tools establish contracts between deterministic systems. Tools are a new kind of software establishing contracts between deterministic systems and non-deterministic agents. When a user asks "Should I bring an umbrella?", an agent might call a weather tool, answer from knowledge, or ask clarifying questions.

This means fundamentally rethinking how we write software for agents. Instead of writing tools like APIs for other developers, design them for agents.

The goal is increasing the surface area where agents are effective by providing tools enabling diverse successful strategies. Fortunately, tools ergonomic for agents also end up intuitive for humans.

## How to write tools

### Building a prototype

It's difficult to anticipate which tools agents find ergonomic without hands-on experience. Start by standing up a quick prototype.

When using Claude Code to write tools, give Claude documentation for software libraries, APIs, or SDKs your tools rely on. LLM-friendly documentation can be found in `llms.txt` files on official documentation sites.

Wrap tools in a local MCP server or Desktop extension to connect and test in Claude Code or the Claude Desktop app:
```
claude mcp add <name> <command> [args...]
```

Test tools yourself to identify rough edges. Collect user feedback to build intuition around use-cases and prompts you expect.

### Running an evaluation

Next, measure how well Claude uses your tools by running an evaluation. Collaborate with an agent to analyze results and determine improvements.

#### Generating evaluation tasks

With early prototypes, Claude Code can quickly explore your tools and create dozens of prompt-response pairs. Prompts should be inspired by real-world uses with realistic data sources.

**Strong evaluation tasks** require multiple tool calls, potentially dozens:
* Schedule a meeting with Jane next week to discuss latest project. Attach notes from last planning meeting and reserve a conference room.
* Customer ID 9182 reported triple charges. Find all relevant log entries and determine if other customers were affected.
* Customer Sarah Chen submitted cancellation request. Prepare retention offer: (1) why leaving, (2) most compelling offer, (3) risk factors.

**Weaker tasks** are too simple:
* Schedule meeting with jane@acme.corp next week
* Search logs for `purchase_complete` and `customer_id=9182`
* Find cancellation request by Customer ID 45892

Each prompt pairs with a verifiable outcome. Verifiers can be simple string comparison or Claude judging the response. Avoid strict verifiers rejecting correct responses due to formatting differences.

#### Running the evaluation

Run evaluation programmatically with direct LLM API calls. Use simple agentic loops (`while`-loops with alternating LLM and tool calls) for each task.

Instruct evaluation agents to output reasoning and feedback blocks before tool call blocks. This triggers chain-of-thought behavior increasing effectiveness.

With Claude, enable interleaved thinking for similar functionality. This helps identify why agents do or don't use tools and highlights improvement areas.

Collect metrics beyond accuracy: tool call runtime, total tool calls, token consumption, and tool errors. Tracking calls reveals common workflows and consolidation opportunities.

#### Analyzing results

Agents are helpful partners spotting issues—from contradictory descriptions to inefficient implementations and confusing schemas. However, what agents omit can be more important than what they include.

Observe where agents get stumped. Read reasoning and feedback to identify rough edges. Review raw transcripts to catch behavior not explicitly described. Remember evaluation agents don't necessarily know correct answers and strategies.

Analyze tool calling metrics. Redundant calls suggest pagination or token limit adjustments. Many parameter errors suggest clearer descriptions or better examples.

### Collaborating with agents

Let agents analyze results and improve your tools. Concatenate evaluation transcripts and paste into Claude Code. Claude can analyze transcripts and refactor tools—ensuring consistency when changes are made.

Most advice here came from repeatedly optimizing internal tools with Claude Code. Evaluations were created on internal workspaces mirroring real-world complexity with actual projects, documents, and messages.

Held-out test sets ensured no overfitting to "training" evaluations. These revealed additional improvements beyond expert tool implementations.

## Principles for writing effective tools

### Choosing the right tools

More tools don't always lead to better outcomes. A common error is tools merely wrapping existing software functionality without considering agent affordances.

Agents have limited context (information they can process at once), while computer memory is cheap. Consider searching an address book: traditional software efficiently checks each contact. An LLM agent reading ALL contacts token-by-token wastes limited context on irrelevant information.

Better approach (for agents and humans): search intelligently. Implement `search_contacts` or `message_contact` tools instead of `list_contacts`.

Tools can consolidate functionality, handling multiple operations under the hood. For example:

* Instead of `list_users`, `list_events`, `create_event`, implement `schedule_event` handling availability finding and scheduling
* Instead of `read_logs`, implement `search_logs` returning only relevant lines with context
* Instead of `get_customer_by_id`, `list_transactions`, `list_notes`, implement `get_customer_context` compiling all relevant information at once

Make sure each tool has clear, distinct purpose. Tools should enable agents subdividing and solving tasks like humans would, while reducing context consumed by intermediate outputs.

Too many or overlapping tools distract agents from efficient strategies. Careful, selective planning of tools really pays off.

### Namespacing your tools

Agents access potentially hundreds of tools across multiple MCP servers. Overlapping or vague tools confuse agents about which to use.

Namespacing (grouping related tools under common prefixes) delineates boundaries. For example: `asana_search`, `jira_search` by service and `asana_projects_search`, `asana_users_search` by resource.

Prefix vs. suffix naming has non-trivial effects on evaluations. Choose naming schemes based on your evaluations.

By implementing tools with names reflecting natural task subdivisions, you reduce loaded context and offload agent computation into tool calls themselves. This reduces compounding mistake risks.

### Returning meaningful context

Tool implementations should return only high-signal information. Prioritize contextual relevance over flexibility. Avoid low-level technical identifiers.

**Use**: `name`, `image_url`, `file_type`
**Avoid**: `uuid`, `256px_image_url`, `mime_type`

Agents grapple with natural language names more successfully than cryptic identifiers. Resolving UUIDs to semantically meaningful language significantly improves precision and reduces hallucinations.

Sometimes agents need both natural language and technical identifiers (for downstream tool calls). Add a `response_format` enum parameter allowing control:

```
enum ResponseFormat {
  DETAILED = "detailed",
  CONCISE = "concise"
}
```

Tool response structure (XML, JSON, Markdown) impacts evaluation performance. LLMs perform better with formats matching training data. Select based on your evaluations.

### Optimizing tool responses for token efficiency

Quality context matters. So does quantity returned in tool responses.

Implement pagination, range selection, filtering, and/or truncation with sensible defaults for potentially large responses. Claude Code restricts responses to 25,000 tokens by default.

When truncating, steer agents with helpful instructions. Encourage more token-efficient strategies. Clearly communicate specific, actionable improvements in error responses rather than opaque error codes.

### Prompt-engineering tool descriptions

Tool descriptions and specs are loaded into agent context, collectively steering agents toward effective tool-calling behaviors.

Write descriptions like explaining tools to new team hires. Make implicit context explicit. Describe specialized query formats, niche terminology definitions, and resource relationships clearly. Avoid ambiguity.

Parameter names should be unambiguous: use `user_id` instead of `user`.

Even small refinements yield dramatic improvements. Claude Sonnet 3.5 achieved state-of-the-art SWE-bench Verified after precise tool description refinements dramatically reduced error rates.

## Looking ahead

Building effective tools requires reorienting software development from predictable, deterministic patterns to non-deterministic ones.

Through iterative, evaluation-driven processes, consistent patterns emerge: Effective tools are intentionally and clearly defined, use agent context judiciously, combine in diverse workflows, and enable agents to intuitively solve real-world tasks.

As agents become more capable and deployed in complex environments, tools must evolve alongside them.

---

**Written by** Ken Aizawa with valuable contributions from colleagues across Research, MCP, Product Engineering, Marketing, Design, and Applied AI.
