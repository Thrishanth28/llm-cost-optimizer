/** USD per 1M tokens. */
export type Price = {
  input: number;
  output: number;
  /** Omitted when the provider has no prompt caching. */
  cacheRead?: number;
  /** Multiplier on list price for batch requests, e.g. 0.5. Omitted when there is no batch API. */
  batchMultiplier?: number;
};

export type Workload = {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  /** Share of input that is the same on every request, 0 to 1. */
  repeatedPrefixShare: number;
  /** Share of requests that can wait up to 24 hours, 0 to 1. */
  batchableShare: number;
};

export type Costs = {
  current: number;
  cachingSavings: number;
  batchSavings: number;
  optimised: number;
};

function check(w: Workload) {
  for (const key of ["requestsPerMonth", "inputTokens", "outputTokens"] as const) {
    if (!Number.isFinite(w[key]) || w[key] < 0) throw new RangeError(`${key} must be 0 or more`);
  }
  for (const key of ["repeatedPrefixShare", "batchableShare"] as const) {
    if (!(w[key] >= 0 && w[key] <= 1)) throw new RangeError(`${key} must be between 0 and 1`);
  }
}

/**
 * Batch is applied first, then caching only to the requests left over, so one
 * request never counts both savings.
 * shortcut: ignores cache-write charges and assumes every live request hits the
 * cache, add both before showing caching savings to users.
 */
export function monthlyCosts(w: Workload, p: Price): Costs {
  check(w);
  const inputCost = (w.requestsPerMonth * w.inputTokens * p.input) / 1e6;
  const outputCost = (w.requestsPerMonth * w.outputTokens * p.output) / 1e6;
  const current = inputCost + outputCost;

  const batched = p.batchMultiplier === undefined ? 0 : w.batchableShare;
  const batchSavings = current * batched * (1 - (p.batchMultiplier ?? 1));

  const cacheDiscount = p.cacheRead === undefined || p.input === 0 ? 0 : 1 - p.cacheRead / p.input;
  const cachingSavings = inputCost * (1 - batched) * w.repeatedPrefixShare * cacheDiscount;

  return { current, cachingSavings, batchSavings, optimised: current - batchSavings - cachingSavings };
}
