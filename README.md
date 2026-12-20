# LLM Cost Optimizer

A free web app for engineers and founders who pay for LLM APIs. Describe your workload and see what it costs today, which cheaper options fit, and how much you could save.

Built for the Credex Web Development Intern assignment (Round 1). Meterline is the fictional company in the brief.

**Status:** in progress. Nothing is deployed yet.

## Run it

Needs Node 24 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3000.

The plain-English box needs a Gemini key: copy `.env.example` to `.env.local` and add it there. Without a key, the form still works.

## Check it

```
npm run lint
npm run typecheck
npm test
npm run build
```

After changing a price or score in `lib/models.ts`, run `npm run docs` to update [PRICING_SOURCES.md](PRICING_SOURCES.md), [MODEL_TIERS.md](MODEL_TIERS.md) and [PROMPTS.md](PROMPTS.md).
