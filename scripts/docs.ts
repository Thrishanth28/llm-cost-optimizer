// Writes PRICING_SOURCES.md, the table in MODEL_TIERS.md and the prompt in PROMPTS.md from the code, so they cannot disagree with it.
import { readFileSync, writeFileSync } from "node:fs";
import { CHECKED, MODELS, PROVIDERS, type Model, type Price, type ProviderId, type Task } from "../lib/models.ts";
import { PROMPT, SCHEMA } from "../lib/intake.ts";
import { TASKS, tierOf } from "../lib/tiers.ts";

const checked = `checked ${CHECKED}`;
const io = (p: Price) => `input $${p.input} / output $${p.output} per 1M tokens`;
const cache = (m: Model) =>
  m.price.cacheRead === undefined
    ? "not used in the engine (the provider does not list this model as cacheable)"
    : `write $${m.price.cacheWrite ?? m.price.input} / read $${m.price.cacheRead} per 1M tokens — ${PROVIDERS[m.provider].cacheUrl} — ${checked}`;

let prices = `# Pricing sources

Every price in the engine, in US dollars, standard tier. This file is generated from \`lib/models.ts\` with \`npm run docs\`.

Notes:

- **DeepSeek** charges half price outside peak hours. The engine uses the higher, peak price, so real bills can be lower.
- **Gemini** will charge 1.25x input for cache writes on Gemini 4 models from 12 January 2027. The engine uses today's price.
- **Groq** lists its Llama models as "Contact Sales", with no public price, so the engine uses the open-weight models Groq does price.
- **DeepSeek** sells only two general models, so it has no separate mid-tier.
- Where a provider has no separate cache-write price, writes are charged at the normal input price.
`;
for (const id of Object.keys(PROVIDERS) as ProviderId[]) {
  const p = PROVIDERS[id];
  prices += `\n## ${p.name}\n`;
  prices += p.batchMultiplier
    ? `- Batch: ${(1 - p.batchMultiplier) * 100}% off input and output — ${p.batchUrl} — ${checked}\n`
    : `- Batch: no batch discount listed — ${p.pricingUrl} — ${checked}\n`;
  for (const m of MODELS.filter((x) => x.provider === id)) {
    prices += `- ${m.name}: ${io(m.price)} — ${p.pricingUrl} — ${checked}\n`;
    if (m.longPrompt) prices += `  - Prompts over ${m.longPrompt.over.toLocaleString("en-US")} tokens: ${io(m.longPrompt)} — same page\n`;
    prices += `  - Prompt caching: ${cache(m)}\n`;
  }
}
writeFileSync("PRICING_SOURCES.md", prices);

const tasks = Object.keys(TASKS) as Task[];
const score = (m: Model, t: Task) => {
  const s = m.scores[TASKS[t].score];
  return `${tierOf(m, t)} (${s === undefined ? "no score" : s > 1 ? s : `${Math.round(s * 100)}%`})`;
};
const table = [
  `| Model | ${tasks.map((t) => TASKS[t].label).join(" | ")} |`,
  `|---|${tasks.map(() => "---").join("|")}|`,
  ...MODELS.filter((m) => m.status !== "legacy").map((m) => `| ${m.name}${m.status ? " (preview)" : ""} | ${tasks.map((t) => score(m, t)).join(" | ")} |`),
].join("\n");
const tiers = readFileSync("MODEL_TIERS.md", "utf8");
writeFileSync(
  "MODEL_TIERS.md",
  tiers.replace(/<!-- table -->[\s\S]*<!-- \/table -->/, () => `<!-- table -->\n${table}\n<!-- /table -->`),
);

const prompts = readFileSync("PROMPTS.md", "utf8");
writeFileSync(
  "PROMPTS.md",
  prompts.replace(
    /<!-- prompt -->[\s\S]*<!-- \/prompt -->/,
    () =>
      `<!-- prompt -->\n### System prompt\n\n\`\`\`text\n${PROMPT}\n\`\`\`\n\n### Output schema\n\n\`\`\`json\n${JSON.stringify(SCHEMA, null, 2)}\n\`\`\`\n<!-- /prompt -->`,
  ),
);
