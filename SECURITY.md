# Security Policy

## Supported versions

Security fixes are applied to the latest `main` branch. There is no long-term support train yet.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security problems.

Email **dallas@dallascrilley.com** with:

- A description of the issue and its impact
- Steps to reproduce or a proof of concept
- Affected commit or release if known

You should receive an acknowledgment within a few business days. Coordinated disclosure is preferred: we will work with you on a fix and credit if you want it.

## Secrets and local data

- `ANTHROPIC_API_KEY` must come from the environment (see `.env.example`). Never commit real keys.
- Eval artifacts under `evals/` and `results/` may contain prompt content and model outputs; treat them as sensitive if they include private data.
- This project does not store browser session cookies. Any historical console automation that wrote cookies to the home directory is not part of the public Gradewell surface.

## Scope notes

Gradewell talks to the Anthropic Messages API. Report issues that affect:

- Credential handling or accidental secret leakage
- Path traversal or unsafe file writes in storage helpers
- Injection into grading prompts that could exfiltrate local data when users run untrusted suites

Out of scope: Anthropic platform vulnerabilities (report those to Anthropic).
