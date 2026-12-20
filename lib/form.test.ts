import assert from "node:assert/strict";
import { test } from "node:test";
import { newDraft, parseState, toWorkload } from "../app/form.ts";
import { optimise } from "./cost.ts";
import { reason } from "./explain.ts";

test("a saved form survives a page reload", () => {
  const state = { drafts: [{ ...newDraft("1"), requests: "123" }, newDraft("2")], excluded: ["deepseek" as const], review: true };
  assert.deepEqual(parseState(JSON.stringify(state)), state);
});

test("broken saved data falls back to the example", () => {
  const example = { drafts: [newDraft("1")], excluded: [], review: false };
  const badDraft = JSON.stringify({ drafts: [{ ...newDraft("1"), task: "toString" }], excluded: ["nobody"], review: true });
  for (const raw of [null, "{", "5", "[]", '{"drafts":[null]}', '{"drafts":[{"id":"1","modelId":"gone"}]}', badDraft]) {
    assert.deepEqual(parseState(raw), example, String(raw));
  }
});

test("empty, negative and too-large numbers are not calculated", () => {
  for (const patch of [{ requests: "" }, { input: "-1" }, { repeated: "101" }, { output: "abc" }]) {
    assert.equal(toWorkload({ ...newDraft("1"), ...patch }), undefined);
  }
});

test("the explanation names the recommended model", () => {
  const w = toWorkload(newDraft("1"))!;
  const r = optimise(w);
  assert.ok(reason(r, w.task).includes(r.recommended.model.name));
});
