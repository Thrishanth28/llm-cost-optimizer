"use client";

import { useMemo, useSyncExternalStore } from "react";
import { COMMITTED_DISCOUNT, optimise, type Result } from "../lib/cost.ts";
import { money, reason, steps } from "../lib/explain.ts";
import { MODELS, PROVIDERS, type ProviderId, type Task } from "../lib/models.ts";
import { TASKS } from "../lib/tiers.ts";
import { NUMBERS, QUALITIES, fieldError, newDraft, parseDrafts, toWorkload, type Draft, type NumberField } from "./form.ts";

const KEY = "workload-v1";
const listeners = new Set<() => void>();
let memory: string | null = null; // used when the browser blocks localStorage
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
};
const write = (drafts: Draft[]) => {
  memory = JSON.stringify(drafts);
  try {
    localStorage.setItem(KEY, memory);
  } catch {}
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function Optimizer() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const drafts = useMemo(() => parseDrafts(raw), [raw]);
  const results = useMemo(
    () =>
      drafts.map((draft) => {
        const work = toWorkload(draft);
        return { draft, result: work && optimise(work) };
      }),
    [drafts],
  );

  const change = (id: string, patch: Partial<Draft>) =>
    write(drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const add = () => write([...drafts, newDraft(String(Math.max(0, ...drafts.map((d) => Number(d.id) || 0)) + 1))]);

  return (
    <div className="columns">
      <form onSubmit={(e) => e.preventDefault()} aria-label="Your workload">
        {raw === null && <p className="example">These are example numbers. Change them to yours.</p>}
        {drafts.map((d, i) => (
          <Line
            key={d.id}
            draft={d}
            number={i + 1}
            onChange={(patch) => change(d.id, patch)}
            onRemove={drafts.length > 1 ? () => write(drafts.filter((x) => x.id !== d.id)) : undefined}
          />
        ))}
        <button type="button" className="add" onClick={add}>
          Add another workload
        </button>
      </form>
      <Results results={results} />
    </div>
  );
}

function Line({ draft: d, number, onChange, onRemove }: {
  draft: Draft;
  number: number;
  onChange: (patch: Partial<Draft>) => void;
  onRemove?: () => void;
}) {
  const id = (name: string) => `${name}-${d.id}`;
  return (
    <fieldset>
      <legend>Workload {number}</legend>
      <div className="field wide">
        <label htmlFor={id("model")}>Model you use now</label>
        <select id={id("model")} value={d.modelId} onChange={(e) => onChange({ modelId: e.target.value })}>
          {(Object.keys(PROVIDERS) as ProviderId[]).map((p) => (
            <optgroup key={p} label={PROVIDERS[p].name}>
              {MODELS.filter((m) => m.provider === p).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.status ? ` (${m.status === "legacy" ? "older" : "preview"})` : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="field wide">
        <label htmlFor={id("task")}>Task</label>
        <select id={id("task")} value={d.task} onChange={(e) => onChange({ task: e.target.value as Task })}>
          {Object.entries(TASKS).map(([value, t]) => (
            <option key={value} value={value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div className="field wide">
        <label htmlFor={id("quality")}>Quality you need</label>
        <select id={id("quality")} value={d.quality} onChange={(e) => onChange({ quality: e.target.value as Draft["quality"] })}>
          {Object.entries(QUALITIES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      {(Object.keys(NUMBERS) as NumberField[]).map((f) => {
        const error = fieldError(d, f);
        return (
          <div className={f === "requests" ? "field wide" : "field"} key={f}>
            <label htmlFor={id(f)}>{NUMBERS[f].label}</label>
            <input
              id={id(f)}
              type="number"
              inputMode="decimal"
              min={0}
              max={NUMBERS[f].max}
              step="any"
              value={d[f]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? id(`${f}-error`) : undefined}
              onChange={(e) => onChange({ [f]: e.target.value })}
            />
            {error && <p className="error" id={id(`${f}-error`)}>{error}</p>}
          </div>
        );
      })}
      {onRemove && (
        <button type="button" className="remove" onClick={onRemove}>
          Remove workload {number}
        </button>
      )}
    </fieldset>
  );
}

function Results({ results }: { results: { draft: Draft; result?: Result }[] }) {
  const done = results.filter((r): r is { draft: Draft; result: Result } => r.result !== undefined);
  const now = done.reduce((sum, r) => sum + r.result.currentCost, 0);
  const next = done.reduce((sum, r) => sum + r.result.recommended.monthlyCost, 0);
  const committed = done.reduce((sum, r) => sum + r.result.committed, 0);
  const saved = now - next;
  const skipped = results.length - done.length;

  return (
    <section aria-labelledby="results-title" className="results">
      <h2 id="results-title">Your savings</h2>
      <dl className="headline">
        <div className="main">
          <dt>You could save per year</dt>
          <dd>{money(saved * 12)}</dd>
        </div>
        <div>
          <dt>Now, per month</dt>
          <dd>{money(now)}</dd>
        </div>
        <div>
          <dt>After changes, per month</dt>
          <dd>{money(next)}</dd>
        </div>
      </dl>
      {skipped > 0 && <p className="error">Fix the marked fields to include {skipped === 1 ? "that workload" : "those workloads"}.</p>}
      {done.length > 0 && saved < 50 && (
        <p className="note">There is little to save here: {money(saved)} a month. It may not be worth the work of changing.</p>
      )}
      {saved > 1000 && (
        <p className="note">
          Meterline&apos;s committed capacity could take about {money(committed)} more off each month, assuming a flat{" "}
          {COMMITTED_DISCOUNT * 100}% off what is left.
        </p>
      )}
      {done.map(({ draft, result }) => (
        <article key={draft.id}>
          <h3>Workload {results.findIndex((r) => r.draft.id === draft.id) + 1}: {TASKS[draft.task].label}</h3>
          <p>{reason(result, draft.task)}</p>
          <div className="scroll" tabIndex={0} role="region" aria-label="Model options">
            <table>
              <thead>
                <tr><th scope="col">Option</th><th scope="col">Quality</th><th scope="col" className="num">Per month</th></tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{result.current.name}<small>What you do now</small></th>
                  <td>Current</td>
                  <td className="num">{money(result.currentCost)}</td>
                </tr>
                {result.top.map((o) => (
                  <tr key={o.model.id} className={o === result.recommended ? "pick" : undefined}>
                    <th scope="row">
                      {o.model.name}
                      {o === result.recommended && <span className="tag">Our pick</span>}
                      {steps(o).length > 0 && <small>Also: {steps(o).join("; ")}</small>}
                    </th>
                    <td>{o.model.id === result.current.id ? "Current" : o.tier[0].toUpperCase() + o.tier.slice(1)}</td>
                    <td className="num">{money(o.monthlyCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ))}
      <p className="fine">
        Estimates from list prices. They assume every model uses the same number of tokens and that you do not use caching
        or batch yet. Test a cheaper model on your own prompts before you switch.
      </p>
    </section>
  );
}
