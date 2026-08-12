import Anthropic from "@anthropic-ai/sdk";
import type { ApiConfig } from "../types.js";

// Character-to-token ratio (empirically ~4 chars/token for English text)
// This provides ~90% accuracy for cost estimation purposes
const CHARS_PER_TOKEN = 4;

// Token costs per million (as of Dec 2024)
export const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  "claude-sonnet-4-20250514": { input: 3, output: 15 },
  "claude-3-5-sonnet-20241022": { input: 3, output: 15 },
  "claude-3-5-haiku-20241022": { input: 1, output: 5 },
  "claude-3-haiku-20240307": { input: 0.25, output: 1.25 },
  "claude-3-opus-20240229": { input: 15, output: 75 },
};

/**
 * Get the default API configuration from environment.
 */
export function getApiConfig(): ApiConfig {
  const apiKey = process.env["ANTHROPIC_API_KEY"];
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY environment variable is required.\n" +
        "Get your key at: https://console.anthropic.com/settings/keys"
    );
  }

  // Validate MAX_CONCURRENT_REQUESTS
  let maxConcurrent = 5; // default
  const maxConcurrentRaw = process.env["MAX_CONCURRENT_REQUESTS"];
  if (maxConcurrentRaw !== undefined) {
    const parsed = parseInt(maxConcurrentRaw, 10);
    if (isNaN(parsed) || parsed < 1) {
      throw new Error(
        "MAX_CONCURRENT_REQUESTS must be a positive integer (>= 1)"
      );
    }
    maxConcurrent = parsed;
  }

  return {
    apiKey,
    maxConcurrent,
    defaultModel: process.env["DEFAULT_MODEL"] ?? "claude-sonnet-4-20250514",
    gradingModel: process.env["GRADING_MODEL"] ?? "claude-3-5-sonnet-20241022",
  };
}

/**
 * Create an Anthropic client.
 */

/** Model defaults only — safe for dry-run / cost estimate without a key. */
export function getModelConfig(): Pick<ApiConfig, "defaultModel" | "gradingModel"> {
  return {
    defaultModel: process.env["DEFAULT_MODEL"] || "claude-sonnet-4-20250514",
    gradingModel: process.env["GRADING_MODEL"] || "claude-sonnet-4-20250514",
  };
}

export function createClient(config?: ApiConfig): Anthropic {
  const conf = config ?? getApiConfig();
  return new Anthropic({ apiKey: conf.apiKey });
}

/**
 * Calculate cost for a completed request (uses actual token counts).
 */
export function calculateCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const costs = MODEL_COSTS[model] ?? MODEL_COSTS["claude-3-5-sonnet-20241022"]!;
  return (inputTokens * costs.input + outputTokens * costs.output) / 1_000_000;
}

/**
 * Estimate token count from text using character-based approximation.
 * Accuracy is ~90% for English text (±10-20% variance).
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

/**
 * Estimate cost for a request before execution.
 * Uses character-based token estimation for input and a conservative
 * default for output tokens.
 */
export function estimateCost(
  model: string,
  inputText: string,
  outputTokenEstimate: number = 500
): { inputTokens: number; outputTokens: number; costUsd: number } {
  const inputTokens = estimateTokens(inputText);
  const costs = MODEL_COSTS[model] ?? MODEL_COSTS["claude-3-5-sonnet-20241022"]!;
  const costUsd = (inputTokens * costs.input + outputTokenEstimate * costs.output) / 1_000_000;
  return { inputTokens, outputTokens: outputTokenEstimate, costUsd };
}

/**
 * Rate limiter for API calls.
 */
export class RateLimiter {
  private queue: Array<() => void> = [];
  private activeCount = 0;
  private readonly maxConcurrent: number;

  constructor(maxConcurrent: number = 5) {
    this.maxConcurrent = maxConcurrent;
  }

  async acquire(): Promise<void> {
    if (this.activeCount < this.maxConcurrent) {
      this.activeCount++;
      return;
    }

    return new Promise<void>((resolve) => {
      this.queue.push(() => {
        this.activeCount++;
        resolve();
      });
    });
  }

  release(): void {
    this.activeCount--;
    const next = this.queue.shift();
    if (next) {
      next();
    }
  }

  async withLimit<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }
}

/**
 * Execute an API call with retry on rate limit errors.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Check if it's a rate limit error
      if (
        error instanceof Anthropic.RateLimitError ||
        (error instanceof Error && error.message.includes("429"))
      ) {
        if (attempt < maxRetries) {
          const delay = baseDelayMs * Math.pow(2, attempt);
          console.warn(`Rate limited, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
          await sleep(delay);
          continue;
        }
      }

      // For other errors, don't retry
      throw error;
    }
  }

  throw lastError ?? new Error("Retry failed with unknown error");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Execute a prompt against the API.
 */
export async function executePrompt(
  client: Anthropic,
  model: string,
  systemPrompt: string,
  userMessage: string
): Promise<{
  output: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}> {
  const startTime = Date.now();

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  const latencyMs = Date.now() - startTime;

  // Extract text content
  const textContent = response.content.find((c) => c.type === "text");
  const output = textContent?.type === "text" ? textContent.text : "";

  return {
    output,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    latencyMs,
  };
}
