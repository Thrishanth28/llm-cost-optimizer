"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { COMMITTED_DISCOUNT, optimise, type Result, type Savings } from "../lib/cost.ts";
import { money, reason, steps } from "../lib/explain.ts";
import { MODELS, PROVIDERS, type ProviderId, type Task } from "../lib/models.ts";
import { TASKS } from "../lib/tiers.ts";
import { MAX_TEXT, NUMBERS, QUALITIES, fieldError, isDraft, newDraft, parseState, toWorkload, type Draft, type NumberField, type State } from "./form.ts";

const KEY = "workload-v2";
const listeners = new Set<() => void>();
let memory: string | null = null; // used when the browser blocks localStorage
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
};
const write = (state: State) => {
  memory = JSON.stringify(state);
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
  const state = useMemo(() => parseState(raw), [raw]);
  const { drafts, excluded, review } = state;
  const results = useMemo(
    () =>
      drafts.map((draft) => {
        const work = toWorkload(draft);
        return { draft, result: work && optimise(work, excluded) };
      }),
    [drafts, excluded],
  );

  const save = (patch: Partial<State>) => write({ ...state, ...patch });
  const change = (id: string, patch: Partial<Draft>) =>
    save({
      drafts: drafts.map((d) =>
        d.id === id ? { ...d, ...patch, inferred: d.inferred?.filter((f) => !(f in patch)) } : d,
      ),
    });
  const add = () =>
    save({ drafts: [...drafts, newDraft(String(Math.max(0, ...drafts.map((d) => Number(d.id) || 0)) + 1))] });

  return (
    <>
    <Intake replaces={raw !== null} onFilled={(filled) => save({ drafts: filled, review: true })} />
    <div className="columns">
      <form onSubmit={(e) => e.preventDefault()} aria-label="Your workload">
        {raw === null && <p className="example">These are example numbers. Change them to yours.</p>}
        {drafts.map((d, i) => (
          <Line
            key={d.id}
            draft={d}
            number={i + 1}
            onChange={(patch) => change(d.id, patch)}
            onRemove={drafts.length > 1 ? () => save({ drafts: drafts.filter((x) => x.id !== d.id) }) : undefined}
          />
        ))}
        <button type="button" className="add" onClick={add}>
          Add another workload
        </button>
        <fieldset className="providers">
          <legend>Companies you can use</legend>
          {(Object.keys(PROVIDERS) as ProviderId[]).map((p) => (
            <label key={p}>
              <input
                type="checkbox"
                checked={!excluded.includes(p)}
                onChange={(e) => save({ excluded: e.target.checked ? excluded.filter((x) => x !== p) : [...excluded, p] })}
              />
              {PROVIDERS[p].name}
            </label>
          ))}
        </fieldset>
      </form>
      {review ? (
        <section className="results" aria-labelledby="review-title">
          <h2 id="review-title">Check the numbers first</h2>
          <p>
            We filled in {drafts.length === 1 ? "1 workload" : `${drafts.length} workloads`} from your description. Fields
            marked <span className="guess">Estimated</span> are guesses. Change anything that looks wrong.
          </p>
          <button type="button" className="primary" onClick={() => save({ review: false })}>
            Looks right, show my savings
          </button>
        </section>
      ) : (
        <Results results={results} />
      )}
    </div>
    </>
  );
}

function Intake({ replaces, onFilled }: { replaces: boolean; onFilled: (drafts: Draft[]) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(20_000),
      });
      const data: { drafts?: unknown; error?: unknown } = await response.json();
      if (response.ok && Array.isArray(data.drafts) && data.drafts.length > 0 && data.drafts.every(isDraft)) {
        onFilled(data.drafts);
        setMessage("Done. Check the numbers below.");
      } else {
        setMessage(typeof data.error === "string" ? data.error : "AI help did not work this time. Please fill in the form yourself.");
      }
    } catch {
      setMessage("AI help did not answer. Please fill in the form yourself.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="intake" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <label htmlFor="describe">Describe your workload in your own words</label>
      <textarea
        id="describe"
        rows={3}
        maxLength={MAX_TEXT}
        required
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="We run a support bot on GPT-4o, about 40k chats a month, with a long system prompt."
        aria-describedby="describe-note"
      />
      <div className="row">
        <button type="submit" className="primary" disabled={busy}>{busy ? "Reading it…" : "Fill in the form for me"}</button>
        <p id="describe-note">
          Sent to Google Gemini, so leave out anything private.{replaces && " This replaces the workloads below."}
        </p>
      </div>
      <p role="status" className="status">{message}</p>
    </form>
  );
}

function Line({ draft: d, number, onChange, onRemove }: {
  draft: Draft;
  number: number;
  onChange: (patch: Partial<Draft>) => void;
  onRemove?: () => void;
}) {
  const id = (name: string) => `${name}-${d.id}`;
  const guess = (f: string) => d.inferred?.includes(f) && <span className="guess">Estimated</span>;
  return (
    <fieldset>
      <legend>Workload {number}</legend>
      <div className="field wide">
        <label htmlFor={id("model")}>Model you use now{guess("modelId")}</label>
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
        <label htmlFor={id("task")}>Task{guess("task")}</label>
        <select id={id("task")} value={d.task} onChange={(e) => onChange({ task: e.target.value as Task })}>
          {Object.entries(TASKS).map(([value, t]) => (
            <option key={value} value={value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div className="field wide">
        <label htmlFor={id("quality")}>Quality you need{guess("quality")}</label>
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
            <label htmlFor={id(f)}>{NUMBERS[f].label}{guess(f)}</label>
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

const LEVERS: Record<keyof Savings, string> = {
  downgrade: "Change the model",
  routing: "Send easy requests to a small model",
  batch: "Use batch for work that can wait",
  caching: "Cache repeated text",
};

function LeverChart({ results }: { results: Result[] }) {
  const rows = (Object.keys(LEVERS) as (keyof Savings)[]).map((key) => ({
    label: LEVERS[key],
    value: results.reduce((sum, r) => sum + r.recommended.savings[key], 0),
  }));
  const max = Math.max(...rows.map((r) => r.value));
  if (max <= 0) return null;
  return (
    <figure className="levers">
      <figcaption>Where the savings come from, per month</figcaption>
      <ul>
        {rows.map((r) => (
          <li key={r.label}>
            <span>{r.label}</span>
            <span className="value">{r.value > 0 ? money(r.value) : "None"}</span>
            <span className="track" aria-hidden="true">
              {r.value > 0 && <span style={{ width: `${(r.value / max) * 100}%` }} />}
            </span>
          </li>
        ))}
      </ul>
    </figure>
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
      <LeverChart results={done.map((r) => r.result)} />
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
