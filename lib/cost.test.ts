import assert from "node:assert/strict";
import { test } from "node:test";
import { monthlyCosts, type Price, type Workload } from "./cost.ts";

// Made-up round prices, so the maths can be checked by hand.
const price: Price = { input: 10, output: 20, cacheRead: 1, batchMultiplier: 0.5 };
// 1,000 requests x 1,000 tokens = 1M input and 1M output tokens.
const work: Workload = {
  requestsPerMonth: 1000,
  inputTokens: 1000,
  outputTokens: 1000,
  repeatedPrefixShare: 0,
  batchableShare: 0,
};
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test("current cost is input plus output at list price", () => {
  const c = monthlyCosts(work, price);
  near(c.current, 30);
  near(c.optimised, 30);
});

test("caching only discounts the repeated part of the input", () => {
  near(monthlyCosts({ ...work, repeatedPrefixShare: 0.5 }, price).cachingSavings, 4.5);
});

test("batch discounts input and output for requests that can wait", () => {
  near(monthlyCosts({ ...work, batchableShare: 0.4 }, price).batchSavings, 6);
});

test("caching and batch are not both counted on the same request", () => {
  const all = monthlyCosts({ ...work, repeatedPrefixShare: 1, batchableShare: 1 }, price);
  near(all.batchSavings, 15);
  near(all.cachingSavings, 0);
  const half = monthlyCosts({ ...work, repeatedPrefixShare: 1, batchableShare: 0.5 }, price);
  near(half.batchSavings, 7.5);
  near(half.cachingSavings, 4.5);
  near(half.optimised, 18);
});

test("no savings when the provider has no caching or batch API", () => {
  const c = monthlyCosts({ ...work, repeatedPrefixShare: 1, batchableShare: 1 }, { input: 10, output: 20 });
  near(c.optimised, c.current);
});

test("bad input is rejected", () => {
  assert.throws(() => monthlyCosts({ ...work, batchableShare: 1.2 }, price), RangeError);
  assert.throws(() => monthlyCosts({ ...work, requestsPerMonth: Number.NaN }, price), RangeError);
});
