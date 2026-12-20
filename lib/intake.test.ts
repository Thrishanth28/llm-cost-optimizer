import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { POST } from "../app/api/intake/route.ts";
import { parseIntake } from "./intake.ts";
import { MAX_TEXT } from "../app/form.ts";
import { PER_DAY, PER_IP_HOUR, allowIntake } from "./limits.ts";

const line = { modelId: "gpt-4o", task: "chat", quality: "good", requests: 40000, input: 3000, output: 400, repeated: 60, batchable: 0, inferred: ["input", "output"] };
const gemini = (text: string) => Response.json({ status: "completed", steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text }] }] });
let visitor = 0;
const ask = (text: unknown, ip = `test-${visitor++}`) =>
  POST(new Request("http://localhost/api/intake", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ text }) }));

const realFetch = globalThis.fetch;
const realError = console.error;
beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-value";
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
  delete process.env.GEMINI_API_KEY;
});

test("a valid AI answer becomes form fields, with guesses marked", () => {
  const [draft] = parseIntake(JSON.stringify({ lines: [line] }))!;
  assert.equal(draft.requests, "40000");
  assert.deepEqual(draft.inferred, ["input", "output"]);
});

test("AI answers that break the schema are refused", () => {
  const bad = [
    { ...line, modelId: "gpt-99" },
    { ...line, requests: "40000" },
    { ...line, repeated: 140 },
    { ...line, input: -5 },
    { ...line, task: "poetry" },
    { ...line, inferred: undefined },
    null,
  ];
  for (const l of bad) assert.equal(parseIntake(JSON.stringify({ lines: [l] })), undefined, JSON.stringify(l));
  for (const text of ["", "Sure! Here you go", "null", "[]", '{"lines":5}']) assert.equal(parseIntake(text), undefined, text);
  assert.equal(parseIntake(JSON.stringify({ lines: Array(7).fill(line) })), undefined);
});

test("the endpoint returns checked fields", async () => {
  globalThis.fetch = async () => gemini(JSON.stringify({ lines: [line] }));
  const response = await ask("support bot");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).drafts[0].modelId, "gpt-4o");
});

test("when the AI fails, the visitor is told to use the form", async () => {
  const failures: (() => Promise<Response>)[] = [
    async () => { throw new DOMException("timed out", "TimeoutError"); },
    async () => new Response("busy", { status: 503 }),
    async () => gemini("not json"),
    async () => Response.json({ status: "failed" }),
  ];
  for (const f of failures) {
    globalThis.fetch = f;
    const response = await ask("support bot");
    assert.equal(response.status, 502);
    assert.match((await response.json()).error, /form yourself/);
  }
});

test("no key, empty text and long text never reach the AI", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return gemini("{}"); };
  assert.equal((await ask("  ")).status, 400);
  assert.equal((await ask(5)).status, 400);
  assert.equal((await ask("a".repeat(MAX_TEXT + 1))).status, 400);
  delete process.env.GEMINI_API_KEY;
  assert.equal((await ask("support bot")).status, 503);
  assert.equal(calls, 0);
});

test("one visitor and the whole site both have a limit", () => {
  const later = Date.now() + 2 * 86_400_000; // after every count above has expired
  for (let i = 0; i < PER_IP_HOUR; i++) assert.ok(allowIntake("same", later));
  assert.equal(allowIntake("same", later), false);
  assert.ok(allowIntake("same", later + 3_600_000));
  const next = later + 2 * 86_400_000;
  for (let i = 0; i < PER_DAY; i++) assert.ok(allowIntake(`v${i}`, next));
  assert.equal(allowIntake("one-more", next), false);
});
