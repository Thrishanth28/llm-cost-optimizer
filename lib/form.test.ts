import assert from "node:assert/strict";
import { test } from "node:test";
import { newDraft, parseDrafts, toWorkload } from "../app/form.ts";
import { optimise } from "./cost.ts";
import { reason } from "./explain.ts";

test("a saved workload survives a page reload", () => {
  const drafts = [{ ...newDraft("1"), requests: "123" }, newDraft("2")];
  assert.deepEqual(parseDrafts(JSON.stringify(drafts)), drafts);
});

test("broken saved data falls back to the example", () => {
  for (const raw of [null, "{", "5", "[]", "[null]", '[{"id":"1","modelId":"gone"}]', JSON.stringify([{ ...newDraft("1"), task: "toString" }])]) {
    assert.deepEqual(parseDrafts(raw), [newDraft("1")], String(raw));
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
