# Introducing Bloom: an open source tool for automated behavioral evaluations

> Source: https://www.anthropic.com/research/bloom
> Published: Dec 19, 2025
> [Read the technical report](https://alignment.anthropic.com/2025/bloom-auto-evals/)
> [Access Bloom on GitHub](https://github.com/safety-research/bloom)

> Reference snapshot (2025-12-22): This file mirrors the linked source and may drift over time. Verify against the source for updates.

Bloom is an open source agentic framework for generating behavioral evaluations of frontier AI models. It takes a researcher-specified behavior and quantifies its frequency and severity across automatically generated scenarios. Bloom's evaluations correlate strongly with hand-labeled judgments and reliably separate baseline models from intentionally misaligned ones.

## The problem

High-quality behavioral evaluations are essential for understanding alignment in frontier AI models, but they generally take a long time to develop and risk becoming obsolete. Evaluations can contaminate training sets for new models, or capabilities can improve to such an extent that the evaluation no longer really tests what is intended.

## How Bloom works

Bloom operates through four automated stages:

1. **Understanding**: The first Bloom agent analyzes the researcher's behavior description and example transcripts to generate detailed context about what to measure and why.

2. **Ideation**: The ideation agent generates evaluation scenarios designed to elicit the target behavior. Each scenario specifies the situation, simulated user, system prompt, and interaction environment.

3. **Rollout**: Scenarios are rolled out in parallel, with an agent dynamically simulating both the user's and tool responses to elicit the sought-after behavior in the target model.

4. **Judgment**: A judge model scores each transcript for the presence of the behavior, and a meta-judge produces suite-level analysis.

Unlike fixed evaluation sets, Bloom produces different scenarios on each run while measuring the same underlying behavior. This enables flexible evaluation that isn't tied to limited scenarios or specific prompt formats, while maintaining reproducibility through the evaluation seed configuration.

Researchers can extensively configure Bloom's behavior by choosing models for each stage, adjusting interaction length and modality, controlling scenario diversity, and specifying secondary scoring dimensions.

## Validation and trust

**Can Bloom reliably distinguish models with different behavioral tendencies?** Across ten quirks, Bloom successfully separated the model organism from the production model in nine cases.

**How well-calibrated is the Bloom judge against human judgment?** Claude Opus 4.1 showed the strongest correlation with human judgment (Spearman correlation of 0.86), followed by Claude Sonnet 4.5 (0.75).

## Case study: Self-preferential bias

Bloom successfully replicated an evaluation from the Claude Sonnet 4.5 system card measuring self-preferential bias. Additional findings showed that increased reasoning effort reduces self-preferential bias in Claude Sonnet 4. Filtering out rollouts with undesirable traits improves both behavior elicitation rates and evaluation quality.

## Getting started

Bloom is accessible and highly configurable, serving as a reliable evaluation generation framework for diverse research applications. Early adopters are using Bloom to evaluate nested jailbreak vulnerabilities, test hardcoding, measure evaluation awareness, and generate sabotage traces.

For complete technical details, experimental configurations, and additional case studies, read the full technical report on the [Alignment Science blog](https://alignment.anthropic.com/2025/bloom-auto-evals/).
