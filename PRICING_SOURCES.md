# Pricing sources

Every price in the engine, in US dollars, standard tier. This file is generated from `lib/models.ts` with `npm run docs`.

Notes:

- **DeepSeek** charges half price outside peak hours. The engine uses the higher, peak price, so real bills can be lower.
- **Gemini** will charge 1.25x input for cache writes on Gemini 4 models from 12 January 2027. The engine uses today's price.
- **Groq** lists its Llama models as "Contact Sales", with no public price, so the engine uses the open-weight models Groq does price.
- **DeepSeek** sells only two general models, so it has no separate mid-tier.
- Where a provider has no separate cache-write price, writes are charged at the normal input price.

## OpenAI
- Batch: 50% off input and output — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-20
- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompts over 272,000 tokens: input $16 / output $60 per 1M tokens — same page
  - Prompt caching: write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompts over 272,000 tokens: input $4 / output $15 per 1M tokens — same page
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompts over 272,000 tokens: input $2 / output $7.5 per 1M tokens — same page
  - Prompt caching: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
- GPT-6 Luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompts over 272,000 tokens: input $0.2 / output $0.75 per 1M tokens — same page
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
- GPT-5.5: input $5 / output $30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompts over 272,000 tokens: input $10 / output $45 per 1M tokens — same page
  - Prompt caching: write $5 / read $0.5 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
- GPT-4o: input $2.5 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompt caching: write $2.5 / read $1.25 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20
- GPT-4o mini: input $0.15 / output $0.6 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
  - Prompt caching: write $0.15 / read $0.075 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20

## Anthropic
- Batch: 50% off input and output — https://platform.claude.com/docs/en/about-claude/pricing#batch-processing — checked 2026-12-20
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompt caching: write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompt caching: write $5 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompts over 100,000 tokens: input $0.5 / output $2.5 per 1M tokens — same page
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
- Claude Opus 4.8: input $5 / output $25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompt caching: write $6.25 / read $0.5 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
- Claude Sonnet 4.6: input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompt caching: write $3.75 / read $0.3 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20
- Claude Haiku 4.5: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20
  - Prompt caching: write $1.25 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20

## Google Gemini
- Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini 4 Carbon: input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
  - Prompt caching: write $4 / read $0.2 per 1M tokens — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-20
- Gemini 4 Neon: input $3 / output $15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
  - Prompt caching: write $3 / read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-20
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
  - Prompt caching: write $1.5 / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-20
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
  - Prompt caching: not used in the engine (the provider does not list this model as cacheable)

## Mistral
- Batch: 50% off input and output — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-20
- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
  - Prompt caching: write $0.7 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20
- Mistral 5 Flash: input $0.21 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
  - Prompt caching: write $0.21 / read $0.025 per 1M tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20
- Mistral 5 Nano: input $0.105 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
  - Prompt caching: write $0.105 / read $0.0125 per 1M tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20

## DeepSeek
- Batch: no batch discount listed — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
  - Prompt caching: write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-20
- DeepSeek V4.1 Flash: input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
  - Prompt caching: write $0.3 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-20

## Groq (open-weight models)
- Batch: 50% off input and output — https://console.groq.com/docs/batch — checked 2026-12-20
- GPT-OSS 120B on Groq: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
  - Prompt caching: write $0.33 / read $0.165 per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-20
- Qwen3.8 27B on Groq: input $0.8 / output $4 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
  - Prompt caching: not used in the engine (the provider does not list this model as cacheable)
- GPT-OSS 20B on Groq: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
  - Prompt caching: write $0.17 / read $0.085 per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-20
