import assert from "node:assert/strict";
import { test } from "node:test";
import { listCost, optimise, type Workload } from "./cost.ts";
import { MODELS, PROVIDERS, modelById, type Task } from "./models.ts";
import { TASKS, tierOf } from "./tiers.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} is not ${b}`);

// 100,000 requests x 10,000 input + 1,000 output = 1,000M input and 100M output tokens.
const work: Workload = {
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 100_000,
  inputTokens: 10_000,
  outputTokens: 1_000,
  task: "code",
  quality: "frontier",
  repeatedPrefixShare: 0,
  batchableShare: 0,
};
/** The setup where the user keeps their model, which is always worked out. */
const stay = (w: Workload) => {
  const r = optimise({ ...w, quality: "frontier", modelId: "gemini-helium" });
  assert.equal(r.recommended.model.id, "gemini-helium");
  return r;
};

test("current cost is requests x tokens x list price", () => {
  near(optimise(work).currentCost, 1000 * 2 + 100 * 10);
});

test("batch takes half off the share that can wait", () => {
  const r = stay({ ...work, batchableShare: 0.4 });
  near(r.currentCost, 1000 * 1.5 + 100 * 7.5);
  near(r.recommended.savings.batch, 2250 * 0.4 * 0.5);
});

test("caching uses the cache price on the repeated input only", () => {
  // 100,000 requests a month is 11.6 per 5 minutes, so nearly every request hits the cache.
  const hit = 1 - Math.exp((-100_000 * 5) / 43_200);
  near(stay({ ...work, repeatedPrefixShare: 0.5 }).recommended.savings.caching, 500 * hit * (1.5 - 0.075));
});

test("batch and caching are never counted on the same request", () => {
  const all = stay({ ...work, repeatedPrefixShare: 1, batchableShare: 1 }).recommended;
  near(all.savings.caching, 0);
  near(all.savings.batch, 1125);
});

test("levers are not double-counted: they add up to exactly the money saved", () => {
  for (const modelId of ["gpt-5.5", "claude-opus-4-8", "gpt-4o", "gemini-4-carbon"]) {
    for (const task of Object.keys(TASKS) as Task[]) {
      for (const quality of ["frontier", "good", "cheapest"] as const) {
        const w = { ...work, modelId, task, quality, repeatedPrefixShare: 0.6, batchableShare: 0.3 };
        const { currentCost, top } = optimise(w);
        for (const o of top) {
          const saved = Object.values(o.savings).reduce((a, b) => a + b, 0);
          near(currentCost - saved, o.monthlyCost);
          assert.ok(o.monthlyCost > 0 && Object.values(o.savings).every((s) => s >= 0));
        }
      }
    }
  }
});

test("caching on a replaced model is not claimed at the old model's price", () => {
  const w: Workload = { ...work, modelId: "gpt-5.5", quality: "good", repeatedPrefixShare: 0.8 };
  const { recommended } = optimise(w);
  assert.notEqual(recommended.model.id, "gpt-5.5");
  const newInputBill = 1000 * recommended.model.price.input;
  assert.ok(recommended.savings.caching < newInputBill * 0.8);
});

test("no caching saving when requests are rare or the prefix is too short", () => {
  near(stay({ ...work, repeatedPrefixShare: 0.1 }).recommended.savings.caching, 0);
  // Paying to write a cache that expires before it is used again must not be recommended.
  const rare = optimise({ ...work, modelId: "claude-haiku-5-5", quality: "frontier", requestsPerMonth: 100, repeatedPrefixShare: 1 });
  near(rare.recommended.savings.caching, 0);
});

test("quality rule: 'must stay frontier' never recommends a lower tier", () => {
  for (const task of Object.keys(TASKS) as Task[]) {
    const { recommended } = optimise({ ...work, modelId: "gpt-5.5", task });
    if (recommended.model.id !== "gpt-5.5") assert.equal(recommended.tier, "frontier", task);
    assert.equal(recommended.savings.routing, 0);
  }
});

test("models that fail tool tests are never recommended for code or agents", () => {
  for (const task of ["code", "agentic"] as const) {
    for (const o of optimise({ ...work, modelId: "gpt-5.5", task, quality: "cheapest" }).top) {
      assert.ok(o.model.id === "gpt-5.5" || o.tier !== "unsuited");
    }
  }
});

test("old and preview models are never recommended to someone who does not use them", () => {
  for (const task of Object.keys(TASKS) as Task[]) {
    for (const quality of ["frontier", "good", "cheapest"] as const) {
      for (const o of optimise({ ...work, modelId: "claude-opus-4-8", task, quality }).top) {
        assert.ok(o.model.id === "claude-opus-4-8" || !o.model.status, o.model.id);
        assert.ok(!o.easyModel?.status);
      }
    }
  }
});

test("an efficient setup is told to stay", () => {
  const { recommended, currentCost } = optimise({ ...work, modelId: "mistral-5-nano", quality: "good" });
  assert.equal(recommended.model.id, "mistral-5-nano");
  near(recommended.monthlyCost, currentCost);
});

test("long prompts use the long-prompt price and skip models they do not fit", () => {
  const haiku = modelById("claude-haiku-5-5")!;
  near(listCost({ ...work, inputTokens: 200_000, requestsPerMonth: 5 }, haiku), 0.5 + 0.005 * 2.5);
  const big = optimise({ ...work, inputTokens: 200_000, task: "chat", quality: "cheapest", modelId: "gpt-5.5" });
  assert.ok(big.top.every((o) => o.model.provider !== "groq"));
});

test("excluded providers are never recommended", () => {
  const w: Workload = { ...work, modelId: "gpt-5.5", quality: "good" };
  const first = optimise(w).recommended.model.provider;
  for (const o of optimise(w, [first]).top) assert.notEqual(o.model.provider, first);
});

test("bad input is rejected", () => {
  assert.throws(() => optimise({ ...work, batchableShare: 1.2 }), RangeError);
  assert.throws(() => optimise({ ...work, requestsPerMonth: Number.NaN }), RangeError);
  assert.throws(() => optimise({ ...work, modelId: "nope" }), RangeError);
});

test("model data is complete", () => {
  assert.equal(new Set(MODELS.map((m) => m.id)).size, MODELS.length);
  for (const id of Object.keys(PROVIDERS)) assert.ok(MODELS.some((m) => m.provider === id && !m.status), id);
  for (const m of MODELS) {
    assert.ok(m.price.input > 0 && m.price.output > 0, m.id);
    assert.ok((m.price.cacheRead ?? 0) < m.price.input, m.id);
  }
  for (const task of Object.keys(TASKS) as Task[]) {
    assert.ok(MODELS.some((m) => tierOf(m, task) === "frontier"), task);
  }
});
