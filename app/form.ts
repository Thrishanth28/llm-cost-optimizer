import type { Quality, Workload } from "../lib/cost.ts";
import { PROVIDERS, modelById, type ProviderId, type Task } from "../lib/models.ts";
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
  /** Fields the AI guessed, until the user edits them. */
  inferred?: string[];
};

export type State = {
  drafts: Draft[];
  excluded: ProviderId[];
  /** True while the user still has to check what the AI filled in. */
  review: boolean;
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

/** Longest description the AI box accepts, in characters. */
export const MAX_TEXT = 2000;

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

export function isDraft(value: unknown): value is Draft {
  if (value === null || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  return (
    typeof d.id === "string" &&
    typeof d.modelId === "string" &&
    modelById(d.modelId) !== undefined &&
    typeof d.task === "string" &&
    Object.hasOwn(TASKS, d.task) &&
    typeof d.quality === "string" &&
    Object.hasOwn(QUALITIES, d.quality) &&
    Object.keys(NUMBERS).every((f) => typeof d[f] === "string") &&
    (d.inferred === undefined || (Array.isArray(d.inferred) && d.inferred.every((f) => typeof f === "string")))
  );
}

/** Saved text can be old or edited by hand, so anything unexpected is dropped. */
export function parseState(raw: string | null): State {
  let value: Partial<Record<keyof State, unknown>> | null = null;
  try {
    value = JSON.parse(raw ?? "null");
  } catch {}
  const drafts = Array.isArray(value?.drafts) ? value.drafts.filter(isDraft) : [];
  const excluded = Array.isArray(value?.excluded) ? value.excluded : [];
  return {
    drafts: drafts.length ? drafts : [newDraft("1")],
    excluded: (Object.keys(PROVIDERS) as ProviderId[]).filter((p) => excluded.includes(p)),
    review: drafts.length > 0 && value?.review === true,
  };
}
