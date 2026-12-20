import type { Quality, Workload } from "../lib/cost.ts";
import { modelById, type Task } from "../lib/models.ts";
import { TASKS } from "../lib/tiers.ts";

/** What the user typed. Numbers stay as text so a field can be empty while editing. */
export type Draft = {
  id: string;
  modelId: string;
  task: Task;
  quality: Quality;
  requests: string;
  input: string;
  output: string;
  /** 0 to 100 */
  repeated: string;
  /** 0 to 100 */
  batchable: string;
};

export const QUALITIES: Record<Quality, string> = {
  frontier: "Must stay frontier",
  good: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const NUMBERS = {
  requests: { label: "Requests per month", max: 1e11 },
  input: { label: "Input tokens per request", max: 1e6 },
  output: { label: "Output tokens per request", max: 1e6 },
  repeated: { label: "Input that repeats (%)", max: 100 },
  batchable: { label: "Can wait 24 hours (%)", max: 100 },
} as const;
export type NumberField = keyof typeof NUMBERS;

export const newDraft = (id: string): Draft => ({
  id,
  modelId: "gpt-5.5",
  task: "chat",
  quality: "good",
  requests: "40000",
  input: "3000",
  output: "400",
  repeated: "60",
  batchable: "0",
});

export function fieldError(d: Draft, field: NumberField): string | undefined {
  const n = Number(d[field]);
  const { max } = NUMBERS[field];
  if (d[field].trim() === "" || !Number.isFinite(n) || n < 0) return "Enter a number, 0 or more.";
  if (n > max) return `Enter ${max.toLocaleString("en-US")} or less.`;
}

export function toWorkload(d: Draft): Workload | undefined {
  if ((Object.keys(NUMBERS) as NumberField[]).some((f) => fieldError(d, f))) return undefined;
  return {
    modelId: d.modelId,
    task: d.task,
    quality: d.quality,
    requestsPerMonth: Number(d.requests),
    inputTokens: Number(d.input),
    outputTokens: Number(d.output),
    repeatedPrefixShare: Number(d.repeated) / 100,
    batchableShare: Number(d.batchable) / 100,
  };
}

/** Saved text can be old or edited by hand, so anything unexpected is dropped. */
export function parseDrafts(raw: string | null): Draft[] {
  const fallback = [newDraft("1")];
  if (!raw) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return fallback;
    const ok = value.filter(
      (d): d is Draft =>
        d !== null &&
        typeof d === "object" &&
        typeof d.id === "string" &&
        typeof d.modelId === "string" &&
        modelById(d.modelId) !== undefined &&
        Object.hasOwn(TASKS, d.task) &&
        Object.hasOwn(QUALITIES, d.quality) &&
        Object.keys(NUMBERS).every((f) => typeof d[f] === "string"),
    );
    return ok.length ? ok : fallback;
  } catch {
    return fallback;
  }
}
