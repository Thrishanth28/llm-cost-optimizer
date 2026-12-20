/**
 * Worst case per call: about 3,500 input and 1,500 output tokens on Gemini 3.5 Flash-Lite, under $0.005.
 * 500 calls a day is then under $2.50, half of the $5 limit.
 */
export const PER_DAY = 500;
export const PER_IP_HOUR = 10;
const HOUR = 3_600_000;

// shortcut: counts live in one server's memory, so several servers would each get the full allowance.
// Move to the database before the site goes live.
const hits = new Map<string, { count: number; resets: number }>();

function take(key: string, max: number, ms: number, now: number) {
  const hit = hits.get(key);
  if (!hit || hit.resets <= now) {
    hits.set(key, { count: 1, resets: now + ms });
    return true;
  }
  if (hit.count >= max) return false;
  hit.count++;
  return true;
}

/** False when this visitor, or everyone together, has used the allowance. */
export function allowIntake(ip: string, now = Date.now()) {
  for (const [key, hit] of hits) if (hit.resets <= now) hits.delete(key);
  return take(`ip:${ip}`, PER_IP_HOUR, HOUR, now) && take("day", PER_DAY, 24 * HOUR, now);
}
