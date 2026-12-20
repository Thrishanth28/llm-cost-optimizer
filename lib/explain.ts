import { EASY_SHARE, type Option, type Result } from "./cost.ts";
import { TASKS, type Tier } from "./tiers.ts";
import type { Task } from "./models.ts";

export const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n > 0 && n < 100 ? 2 : 0 });

const TIER_TEXT: Record<Tier, string> = {
  frontier: "scores close to the best models",
  good: "scores at least half as high as the best model",
  basic: "has a low or no published score, so test it first",
  unsuited: "scores poorly",
};

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** The extra steps that save money in this option, apart from changing the model. */
export function steps(o: Option): string[] {
  return [
    o.easyModel && `send about ${EASY_SHARE * 100}% of requests (the easy ones) to ${o.easyModel.name}`,
    o.savings.batch > 0 && "use batch for requests that can wait",
    o.savings.caching > 0 && "cache the repeated part of your prompt",
  ].filter((s): s is string => Boolean(s));
}

export function reason({ current, recommended: o }: Result, task: Task): string {
  const todo = list(steps(o));
  if (o.model.id === current.id) {
    return todo ? `Keep ${current.name}, but ${todo}.` : `Keep ${current.name}. We found no change worth making.`;
  }
  return `${o.model.name} ${TIER_TEXT[o.tier]} on ${TASKS[task].benchmark} and costs less${todo ? `; also ${todo}` : ""}.`;
}
