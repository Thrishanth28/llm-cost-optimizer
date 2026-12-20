import { MODELS, PROVIDERS, modelById, type Model, type Price, type ProviderId, type Task } from "./models.ts";
import { tierOf, type Tier } from "./tiers.ts";

export type Quality = "frontier" | "good" | "cheapest";

export type Workload = {
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: Task;
  quality: Quality;
  /** Share of input that is the same on every request, 0 to 1. */
  repeatedPrefixShare: number;
  /** Share of requests that can wait up to 24 hours, 0 to 1. */
  batchableShare: number;
};

export type Savings = { downgrade: number; routing: number; batch: number; caching: number };

export type Option = {
  model: Model;
  tier: Tier;
  /** Model that takes the easy requests, when routing saves money. */
  easyModel?: Model;
  savings: Savings;
  monthlyCost: number;
};

export type Result = {
  current: Model;
  currentCost: number;
  recommended: Option;
  /** Up to three options, cheapest first. */
  top: Option[];
  /** Extra saving from Meterline's committed-use discount on what is left. */
  committed: number;
};

/** Assumption: half of requests are easy enough for a small model. Nobody has measured the user's traffic. */
export const EASY_SHARE = 0.5;
/** Assumption from the brief: a flat 20% off. */
export const COMMITTED_DISCOUNT = 0.2;
/** Changing model takes work, so it must beat the current model's best setup by this much. */
export const MIN_SWITCH_GAIN = 0.1;
const MINUTES_PER_MONTH = 30 * 24 * 60;
const ROUTABLE: Task[] = ["chat", "rag", "summarisation"];
const ALLOWED: Record<Quality, Tier[]> = {
  frontier: ["frontier"],
  good: ["frontier", "good"],
  cheapest: ["frontier", "good", "basic"],
};

function check(w: Workload) {
  for (const key of ["requestsPerMonth", "inputTokens", "outputTokens"] as const) {
    if (!Number.isFinite(w[key]) || w[key] < 0) throw new RangeError(`${key} must be 0 or more`);
  }
  for (const key of ["repeatedPrefixShare", "batchableShare"] as const) {
    if (!(w[key] >= 0 && w[key] <= 1)) throw new RangeError(`${key} must be between 0 and 1`);
  }
}

export function priceFor(model: Model, inputTokens: number): Price {
  return model.longPrompt && inputTokens > model.longPrompt.over ? model.longPrompt : model.price;
}

export function listCost(w: Workload, model: Model, requests = w.requestsPerMonth) {
  const p = priceFor(model, w.inputTokens);
  return (requests * (w.inputTokens * p.input + w.outputTokens * p.output)) / 1e6;
}

/** Batch first, then caching only on the live requests left, so no request earns both. */
function discounts(w: Workload, model: Model, requests: number) {
  const provider = PROVIDERS[model.provider];
  const batched = provider.batchMultiplier === undefined ? 0 : w.batchableShare;
  const batch = listCost(w, model, requests) * batched * (1 - (provider.batchMultiplier ?? 1));

  const p = priceFor(model, w.inputTokens);
  const prefix = w.inputTokens * w.repeatedPrefixShare;
  const live = requests * (1 - batched);
  let caching = 0;
  if (p.cacheRead !== undefined && prefix > 0 && prefix >= model.cacheMinTokens) {
    // Chance that another request arrived before the cache expired, if requests come at random times.
    const hitRate = 1 - Math.exp((-live * provider.cacheMinutes) / MINUTES_PER_MONTH);
    const perToken = hitRate * p.cacheRead + (1 - hitRate) * (p.cacheWrite ?? p.input);
    caching = Math.max(0, (live * prefix * (p.input - perToken)) / 1e6);
  }
  return { batch, caching };
}

function smallestModel(w: Workload, model: Model): Model | undefined {
  return MODELS.filter(
    (m) => m.provider === model.provider && !m.status && fits(w, m) && tierOf(m, w.task) !== "unsuited",
  ).sort((a, b) => listCost(w, a) - listCost(w, b))[0];
}

const fits = (w: Workload, m: Model) => w.inputTokens + w.outputTokens <= m.contextWindow;

/** Order: change model, route easy requests, batch, then cache. Each step only sees the bill left by the one before. */
function buildOption(w: Workload, current: Model, model: Model): Option {
  const setup = (easyModel?: Model): Option => {
    const parts = easyModel
      ? [{ m: model, n: w.requestsPerMonth * (1 - EASY_SHARE) }, { m: easyModel, n: w.requestsPerMonth * EASY_SHARE }]
      : [{ m: model, n: w.requestsPerMonth }];
    const before = listCost(w, current);
    const afterModel = listCost(w, model);
    const afterRouting = parts.reduce((sum, { m, n }) => sum + listCost(w, m, n), 0);
    const off = parts.map(({ m, n }) => discounts(w, m, n));
    const batch = off.reduce((sum, d) => sum + d.batch, 0);
    const caching = off.reduce((sum, d) => sum + d.caching, 0);
    return {
      model,
      tier: tierOf(model, w.task),
      easyModel,
      savings: { downgrade: before - afterModel, routing: afterModel - afterRouting, batch, caching },
      monthlyCost: afterRouting - batch - caching,
    };
  };

  const plain = setup();
  const small = smallestModel(w, model);
  const canRoute =
    small && w.quality === "good" && ROUTABLE.includes(w.task) && listCost(w, small) < listCost(w, model);
  if (!canRoute) return plain;
  const routed = setup(small);
  return routed.monthlyCost < plain.monthlyCost ? routed : plain;
}

/** `excluded` providers are never recommended, but a user already on one can stay there. */
export function optimise(w: Workload, excluded: ProviderId[] = []): Result {
  check(w);
  const current = modelById(w.modelId);
  if (!current) throw new RangeError(`Unknown model: ${w.modelId}`);
  const currentCost = listCost(w, current);

  const stay = buildOption(w, current, current);
  const others = MODELS.filter(
    (m) =>
      m.id !== current.id &&
      !m.status &&
      !excluded.includes(m.provider) &&
      fits(w, m) &&
      ALLOWED[w.quality].includes(tierOf(m, w.task)) &&
      listCost(w, m) < currentCost,
  )
    .map((m) => buildOption(w, current, m))
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  const cheapest = others[0];
  const recommended =
    cheapest && cheapest.monthlyCost <= stay.monthlyCost * (1 - MIN_SWITCH_GAIN) ? cheapest : stay;
  const top = [recommended, ...[...others, stay].filter((o) => o !== recommended)]
    .slice(0, 3)
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  return { current, currentCost, recommended, top, committed: recommended.monthlyCost * COMMITTED_DISCOUNT };
}
