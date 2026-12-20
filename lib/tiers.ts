import { MODELS, type Model, type Scores, type Task } from "./models.ts";

export type Tier = "frontier" | "good" | "basic" | "unsuited";

export const TASKS: Record<Task, { label: string; score: keyof Scores; benchmark: string }> = {
  chat: { label: "Chat", score: "general", benchmark: "Intelligence Index v5.1" },
  classification: { label: "Classification or extraction", score: "general", benchmark: "Intelligence Index v5.1" },
  summarisation: { label: "Summarisation", score: "documents", benchmark: "GDP.pdf v1.1" },
  code: { label: "Code generation", score: "coding", benchmark: "Terminal-Bench 4.1" },
  rag: { label: "RAG or Q&A", score: "documents", benchmark: "GDP.pdf v1.1" },
  agentic: { label: "Agentic or multi-step", score: "agentic", benchmark: "AutomationBench-AA v1.5" },
};

const best = (key: keyof Scores) => Math.max(...MODELS.map((m) => m.scores[key] ?? 0));

/**
 * A tier is the model's score as a share of the best score for that task.
 * Frontier also needs a high general score, so one good benchmark is not enough.
 * Why 75 / 50 / 20: see MODEL_TIERS.md.
 */
export function tierOf(model: Model, task: Task): Tier {
  const key = TASKS[task].score;
  const score = model.scores[key];
  // Failing hard tool-use tests matters here; having no score is no proof it works.
  const risky = task === "code" || task === "agentic";
  if (score === undefined) return risky ? "unsuited" : "basic";
  const share = score / best(key);
  if (risky && share < 0.2) return "unsuited";
  if (share >= 0.75 && (model.scores.general ?? 0) / best("general") >= 0.75) return "frontier";
  return share >= 0.5 ? "good" : "basic";
}
