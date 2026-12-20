# Model tiers

A tier says whether a model is strong enough for a task. The engine only recommends models whose tier meets the quality the user asked for.

## The rule

A model's score is compared with the best score on the benchmark that is closest to the task.

| Tier | Share of the best score |
|---|---|
| frontier | 75% or more, and also 75% or more on the general index |
| good | 50% or more |
| basic | less than 50%, or no published score |
| unsuited | less than 20%, or no score, for code and agentic tasks only. Never recommended |

| User's choice | Tiers allowed |
|---|---|
| Must stay frontier | frontier |
| Good enough is fine | frontier, good |
| Cheapest that works | frontier, good, basic |

## Sources

All scores were read on 2026-12-20 from the Artificial Analysis model leaderboard: https://artificialanalysis.ai/leaderboards/models. What each test measures: https://artificialanalysis.ai/methodology/intelligence-benchmarking.

| Task | Benchmark | Why this one |
|---|---|---|
| Chat, classification or extraction | Intelligence Index v5.1 | A broad average over 9 tests |
| Summarisation, RAG or Q&A | GDP.pdf v1.1 | Answers must be grounded in a long document |
| Code generation | Terminal-Bench 4.1 | The coding test with scores for the most models here |
| Agentic or multi-step | AutomationBench-AA v1.5 | Multi-step work with software tools |

## Placements

<!-- table -->
| Model | Chat | Classification or extraction | Summarisation | Code generation | RAG or Q&A | Agentic or multi-step |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra | frontier (57.6) | frontier (57.6) | frontier (46%) | frontier (64%) | frontier (46%) | frontier (78%) |
| GPT-6.2 Sol | frontier (51.1) | frontier (51.1) | frontier (43%) | frontier (58%) | frontier (43%) | frontier (67%) |
| GPT-6.1 Terra | good (37.9) | good (37.9) | good (42%) | good (43%) | good (42%) | good (60%) |
| GPT-6 Luna | basic (18.8) | basic (18.8) | good (30%) | unsuited (5%) | good (30%) | basic (39%) |
| Claude Fable 5.2 | frontier (58.1) | frontier (58.1) | frontier (42%) | frontier (60%) | frontier (42%) | frontier (69%) |
| Claude Opus 5.5 | frontier (47.6) | frontier (47.6) | frontier (38%) | frontier (56%) | frontier (38%) | good (55%) |
| Claude Sonnet 5.5 | good (37.7) | good (37.7) | good (35%) | good (44%) | good (35%) | good (50%) |
| Claude Haiku 5.5 | basic (26.3) | basic (26.3) | good (30%) | basic (23%) | good (30%) | basic (34%) |
| Gemini 4 Carbon | frontier (55.1) | frontier (55.1) | frontier (41%) | frontier (66%) | frontier (41%) | frontier (78%) |
| Gemini 4 Neon | frontier (56.8) | frontier (56.8) | frontier (42%) | frontier (64%) | frontier (42%) | frontier (87%) |
| Gemini Helium | frontier (49.8) | frontier (49.8) | frontier (36%) | frontier (58%) | frontier (36%) | frontier (81%) |
| Gemini 3.5 Flash-Lite | basic (no score) | basic (no score) | basic (no score) | unsuited (1%) | basic (no score) | basic (34%) |
| Mistral Large 4 | basic (24.4) | basic (24.4) | good (32%) | basic (25%) | good (32%) | good (59%) |
| Mistral 5 Flash (preview) | good (36.7) | good (36.7) | good (48%) | good (44%) | good (48%) | good (79%) |
| Mistral 5 Nano (preview) | good (33.3) | good (33.3) | good (46%) | good (33%) | good (46%) | good (75%) |
| DeepSeek V4 Pro | basic (no score) | basic (no score) | basic (no score) | unsuited (6%) | basic (no score) | basic (39%) |
| DeepSeek V4.1 Flash | good (35.6) | good (35.6) | good (35%) | good (53%) | good (35%) | good (74%) |
| GPT-OSS 120B on Groq | basic (no score) | basic (no score) | basic (no score) | unsuited (0%) | basic (no score) | unsuited (0%) |
| Qwen3.8 27B on Groq (preview) | basic (no score) | basic (no score) | basic (no score) | unsuited (no score) | basic (no score) | unsuited (no score) |
| GPT-OSS 20B on Groq | basic (no score) | basic (no score) | basic (no score) | unsuited (0%) | basic (no score) | unsuited (no score) |
<!-- /table -->

## Where judgment was used

- **The 75 / 50 / 20 cut-offs** are a choice, not a standard.
- **The extra general-index check for frontier** stops one strong result from making a small model "frontier". Without it, Mistral 5 Nano would count as frontier for agents.
- **Classification has no good public test** for these models, so it uses the general index. This is probably too strict, because labelling is easier than most of that index.
- **Reasoning effort:** scores are for "high" effort. Mistral 5 Flash and Nano only have "max" scores published, so they may look slightly better than they are at high effort.
- **Preview models are never recommended.** Mistral 5 Flash and Nano (released as a preview on 17 December 2026) and Qwen3.8 27B on Groq score well for their price, but a company should not move live traffic to a preview. People who already use them can still pick them.
- **Missing scores:** a model without a score is "basic", or "unsuited" for code and agents. Having no proof is not the same as being bad.
- **GPT-OSS 120B on Groq** scored 0 on the coding and agentic tests, so it is never recommended for them.
- A benchmark is not the user's own data. The right next step is always to test the cheaper model on real prompts.
