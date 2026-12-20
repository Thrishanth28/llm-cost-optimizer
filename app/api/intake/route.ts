import { INTAKE_MODEL, PROMPT, SCHEMA, parseIntake } from "../../../lib/intake.ts";
import { MAX_TEXT } from "../../form.ts";
import { allowIntake } from "../../../lib/limits.ts";

const fail = (status: number, error: string) => Response.json({ error }, { status });
const MANUAL = "Please fill in the form yourself.";

type Interaction = { status?: string; steps?: { type?: string; content?: { type?: string; text?: string }[] }[] };

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(503, `AI help is turned off. ${MANUAL}`);

  const body: unknown = await request.json().catch(() => null);
  const text = (body as { text?: unknown } | null)?.text;
  if (typeof text !== "string" || !text.trim()) return fail(400, "Describe your workload first.");
  if (text.length > MAX_TEXT) return fail(400, `Use ${MAX_TEXT} characters or fewer.`);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!allowIntake(ip)) return fail(429, `AI help has reached its limit for now. ${MANUAL}`);

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        model: INTAKE_MODEL,
        system_instruction: PROMPT,
        input: text,
        store: false,
        generation_config: { max_output_tokens: 1500, thinking_level: "minimal" },
        response_format: { type: "text", mime_type: "application/json", schema: SCHEMA },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Gemini answered ${response.status}`);
    const interaction = (await response.json()) as Interaction;
    const answer = (interaction.steps ?? [])
      .filter((s) => s.type === "model_output")
      .flatMap((s) => s.content ?? [])
      .map((c) => c.text ?? "")
      .join("");
    const drafts = parseIntake(answer);
    if (!drafts) throw new Error("Gemini's answer did not match the schema");
    if (drafts.length === 0) return fail(422, `We could not find an LLM workload in that text. Add more detail, or fill in the form yourself.`);
    return Response.json({ drafts });
  } catch (error) {
    // Never log the visitor's text.
    console.error("intake failed:", error instanceof Error ? error.message : "unknown error");
    return fail(502, `AI help did not work this time. ${MANUAL}`);
  }
}
