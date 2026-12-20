/** The day every price and score below was read from its source. */
export const CHECKED = "2026-12-20";

export type Task = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";

/** USD per 1M tokens, standard tier. */
export type Price = {
  input: number;
  output: number;
  /** Omitted when the provider has no prompt caching for this model. */
  cacheRead?: number;
  /** Omitted when writing to the cache costs the normal input price. */
  cacheWrite?: number;
};

/** Artificial Analysis results. Omitted when no score was published. */
export type Scores = {
  /** Intelligence Index v5.1, 0 to 100 */
  general?: number;
  /** Terminal-Bench 4.1, 0 to 1 */
  coding?: number;
  /** AutomationBench-AA v1.5, 0 to 1 */
  agentic?: number;
  /** GDP.pdf v1.1, 0 to 1 */
  documents?: number;
};

export type Model = {
  id: string;
  name: string;
  provider: ProviderId;
  contextWindow: number;
  price: Price;
  /** Used for the whole request when the prompt is longer than `over` tokens. */
  longPrompt?: Price & { over: number };
  cacheMinTokens: number;
  scores: Scores;
  /** People can say they use it, but an old or preview model is never recommended. */
  status?: "legacy" | "preview";
};

export type ProviderId = keyof typeof PROVIDERS;

export const PROVIDERS = {
  openai: {
    name: "OpenAI",
    batchMultiplier: 0.5,
    cacheMinutes: 30,
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    batchUrl: "https://developers.openai.com/api/docs/guides/batch",
    cacheUrl: "https://developers.openai.com/api/docs/guides/prompt-caching",
  },
  anthropic: {
    name: "Anthropic",
    batchMultiplier: 0.5,
    cacheMinutes: 5,
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    batchUrl: "https://platform.claude.com/docs/en/about-claude/pricing#batch-processing",
    cacheUrl: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
  },
  google: {
    name: "Google Gemini",
    batchMultiplier: 0.5,
    cacheMinutes: 5,
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    batchUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    cacheUrl: "https://ai.google.dev/gemini-api/docs/caching",
  },
  mistral: {
    name: "Mistral",
    batchMultiplier: 0.5,
    cacheMinutes: 5,
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    batchUrl: "https://docs.mistral.ai/inference/batch-processing",
    cacheUrl: "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching",
  },
  deepseek: {
    name: "DeepSeek",
    batchMultiplier: undefined,
    cacheMinutes: 5,
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    batchUrl: undefined,
    cacheUrl: "https://api-docs.deepseek.com/guides/kv_cache",
  },
  groq: {
    name: "Groq (open-weight models)",
    batchMultiplier: 0.5,
    cacheMinutes: 120,
    pricingUrl: "https://console.groq.com/docs/models",
    batchUrl: "https://console.groq.com/docs/batch",
    cacheUrl: "https://console.groq.com/docs/prompt-caching",
  },
} as const;

const M = 1_000_000;

// Scores are for "high" reasoning effort where it was published.
export const MODELS: Model[] = [
  { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", provider: "openai", contextWindow: M, cacheMinTokens: 1024, price: { input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10 }, longPrompt: { over: 272_000, input: 16, output: 60, cacheRead: 0.8, cacheWrite: 20 }, scores: { general: 57.6, coding: 0.64, agentic: 0.78, documents: 0.46 } },
  { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", provider: "openai", contextWindow: M, cacheMinTokens: 1024, price: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 }, longPrompt: { over: 272_000, input: 4, output: 15, cacheRead: 0.2, cacheWrite: 5 }, scores: { general: 51.1, coding: 0.58, agentic: 0.67, documents: 0.43 } },
  { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", provider: "openai", contextWindow: M, cacheMinTokens: 1024, price: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25 }, longPrompt: { over: 272_000, input: 2, output: 7.5, cacheRead: 0.1, cacheWrite: 2.5 }, scores: { general: 37.9, coding: 0.43, agentic: 0.6, documents: 0.42 } },
  { id: "gpt-6-luna", name: "GPT-6 Luna", provider: "openai", contextWindow: M, cacheMinTokens: 1024, price: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 }, longPrompt: { over: 272_000, input: 0.2, output: 0.75, cacheRead: 0.02, cacheWrite: 0.25 }, scores: { general: 18.8, coding: 0.05, agentic: 0.39, documents: 0.3 } },
  { id: "gpt-5.5", name: "GPT-5.5", provider: "openai", status: "legacy", contextWindow: M, cacheMinTokens: 1024, price: { input: 5, output: 30, cacheRead: 0.5 }, longPrompt: { over: 272_000, input: 10, output: 45, cacheRead: 1 }, scores: {} },
  { id: "gpt-4o", name: "GPT-4o", provider: "openai", status: "legacy", contextWindow: 128_000, cacheMinTokens: 1024, price: { input: 2.5, output: 10, cacheRead: 1.25 }, scores: {} },
  { id: "gpt-4o-mini", name: "GPT-4o mini", provider: "openai", status: "legacy", contextWindow: 128_000, cacheMinTokens: 1024, price: { input: 0.15, output: 0.6, cacheRead: 0.075 }, scores: {} },

  { id: "claude-fable-5-2", name: "Claude Fable 5.2", provider: "anthropic", contextWindow: M, cacheMinTokens: 512, price: { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 }, scores: { general: 58.1, coding: 0.6, agentic: 0.69, documents: 0.42 } },
  { id: "claude-opus-5-5", name: "Claude Opus 5.5", provider: "anthropic", contextWindow: M, cacheMinTokens: 512, price: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }, scores: { general: 47.6, coding: 0.56, agentic: 0.55, documents: 0.38 } },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", provider: "anthropic", contextWindow: M, cacheMinTokens: 512, price: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 }, scores: { general: 37.7, coding: 0.44, agentic: 0.5, documents: 0.35 } },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", provider: "anthropic", contextWindow: M, cacheMinTokens: 512, price: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 }, longPrompt: { over: 100_000, input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite: 0.625 }, scores: { general: 26.3, coding: 0.23, agentic: 0.34, documents: 0.3 } },
  { id: "claude-opus-4-8", name: "Claude Opus 4.8", provider: "anthropic", status: "legacy", contextWindow: M, cacheMinTokens: 1024, price: { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 }, scores: {} },
  { id: "claude-sonnet-4-6", name: "Claude Sonnet 4.6", provider: "anthropic", status: "legacy", contextWindow: M, cacheMinTokens: 1024, price: { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 }, scores: {} },
  { id: "claude-haiku-4-5", name: "Claude Haiku 4.5", provider: "anthropic", status: "legacy", contextWindow: 200_000, cacheMinTokens: 4096, price: { input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 }, scores: {} },

  { id: "gemini-4-carbon", name: "Gemini 4 Carbon", provider: "google", contextWindow: M, cacheMinTokens: 4096, price: { input: 4, output: 20, cacheRead: 0.2 }, scores: { general: 55.1, coding: 0.66, agentic: 0.78, documents: 0.41 } },
  { id: "gemini-4-neon", name: "Gemini 4 Neon", provider: "google", contextWindow: M, cacheMinTokens: 4096, price: { input: 3, output: 15, cacheRead: 0.15 }, scores: { general: 56.8, coding: 0.64, agentic: 0.87, documents: 0.42 } },
  { id: "gemini-helium", name: "Gemini Helium", provider: "google", contextWindow: M, cacheMinTokens: 4096, price: { input: 1.5, output: 7.5, cacheRead: 0.075 }, scores: { general: 49.8, coding: 0.58, agentic: 0.81, documents: 0.36 } },
  // No cacheRead: Google's table of cacheable models does not list it.
  { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", provider: "google", contextWindow: M, cacheMinTokens: 4096, price: { input: 0.3, output: 2.5 }, scores: { coding: 0.01, agentic: 0.34 } },

  { id: "mistral-large-4", name: "Mistral Large 4", provider: "mistral", contextWindow: M, cacheMinTokens: 1024, price: { input: 0.7, output: 2.1, cacheRead: 0.07 }, scores: { general: 24.4, coding: 0.25, agentic: 0.59, documents: 0.32 } },
  { id: "mistral-5-flash", name: "Mistral 5 Flash", provider: "mistral", status: "preview", contextWindow: M, cacheMinTokens: 1024, price: { input: 0.21, output: 0.6, cacheRead: 0.025 }, scores: { general: 36.7, coding: 0.44, agentic: 0.79, documents: 0.48 } },
  { id: "mistral-5-nano", name: "Mistral 5 Nano", provider: "mistral", status: "preview", contextWindow: M, cacheMinTokens: 1024, price: { input: 0.105, output: 0.3, cacheRead: 0.0125 }, scores: { general: 33.3, coding: 0.33, agentic: 0.75, documents: 0.46 } },

  // Peak prices. Off-peak is half, so real bills can be lower.
  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", provider: "deepseek", contextWindow: M, cacheMinTokens: 1024, price: { input: 1.32, output: 3.96, cacheRead: 0.044 }, scores: { coding: 0.06, agentic: 0.39 } },
  { id: "deepseek-flash", name: "DeepSeek V4.1 Flash", provider: "deepseek", contextWindow: M, cacheMinTokens: 1024, price: { input: 0.3, output: 1.2, cacheRead: 0.006 }, scores: { general: 35.6, coding: 0.53, agentic: 0.74, documents: 0.35 } },

  { id: "groq-gpt-oss-120b", name: "GPT-OSS 120B on Groq", provider: "groq", contextWindow: 131_072, cacheMinTokens: 1024, price: { input: 0.33, output: 0.71, cacheRead: 0.165 }, scores: { coding: 0, agentic: 0 } },
  { id: "groq-qwen3.8-27b", name: "Qwen3.8 27B on Groq", provider: "groq", status: "preview", contextWindow: 131_072, cacheMinTokens: 1024, price: { input: 0.8, output: 4 }, scores: {} },
  { id: "groq-gpt-oss-20b", name: "GPT-OSS 20B on Groq", provider: "groq", contextWindow: 131_072, cacheMinTokens: 1024, price: { input: 0.17, output: 0.36, cacheRead: 0.085 }, scores: { coding: 0 } },
];

export const modelById = (id: string) => MODELS.find((m) => m.id === id);
