/**
 * Photo check through Google's Gemini API (free tier with a key from
 * aistudio.google.com). Server-only: the key never leaves the laptop.
 * Plain REST, so no extra package is needed.
 */
import { SCAN_SYSTEM, SCAN_USER, ScanSchema, type ScanAnswer } from "./scanPrompt";

/**
 * Models to try in order: when one is busy (Google's free tier often is) or
 * slow, the next one answers. Set GEMINI_MODEL to try one model first.
 */
const MODELS = ["gemini-2.5-flash", "gemini-3.5-flash", "gemini-flash-latest"];
const PER_MODEL_TIMEOUT_MS = 40_000;

/** The answer's shape, in the schema format Gemini reads. */
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isFood: { type: "BOOLEAN" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          portion: { type: "STRING" },
          kcalLow: { type: "NUMBER" },
          kcalHigh: { type: "NUMBER" },
          protein: { type: "NUMBER" },
          carbs: { type: "NUMBER" },
          fat: { type: "NUMBER" },
        },
        required: ["name", "portion", "kcalLow", "kcalHigh", "protein", "carbs", "fat"],
      },
    },
    confidence: { type: "STRING", enum: ["low", "medium", "high"] },
    note: { type: "STRING" },
  },
  required: ["isFood", "items", "confidence", "note"],
};

export type GeminiOutcome = { answer: ScanAnswer } | { error: "not_connected" | "limit" | "failed" };

export async function geminiScan(key: string, mediaType: string, data: string): Promise<GeminiOutcome> {
  const first = process.env.GEMINI_MODEL?.trim();
  const models = first ? [first, ...MODELS.filter((m) => m !== first)] : MODELS;
  let hitLimit = false;
  for (const model of models) {
    const out = await tryModel(model, key, mediaType, data);
    if (out === "limit") hitLimit = true;
    else if (out !== "busy") return out;
  }
  return { error: hitLimit ? "limit" : "failed" };
}

/** One model's answer, or "busy" / "limit" when the next model should be tried. */
async function tryModel(model: string, key: string, mediaType: string, data: string): Promise<GeminiOutcome | "busy" | "limit"> {
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SCAN_SYSTEM }] },
        contents: [{ role: "user", parts: [{ inline_data: { mime_type: mediaType, data } }, { text: SCAN_USER }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: RESPONSE_SCHEMA, temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
    });
  } catch (err) {
    console.error(`[scan] Gemini ${model} did not answer`, err instanceof Error ? err.message : err);
    return "busy";
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const status = body?.error?.status as string | undefined;
    console.error(`[scan] Gemini ${model} error`, res.status, status, body?.error?.message);
    // Overloaded, retired or not offered to this key: try the next model.
    if (res.status === 503 || res.status === 500 || res.status === 404 || status === "UNAVAILABLE" || status === "NOT_FOUND") return "busy";
    // Free-tier limits are per model, so another model may still have checks left.
    if (res.status === 429 || status === "RESOURCE_EXHAUSTED") return "limit";
    if (res.status === 401 || res.status === 403 || JSON.stringify(body ?? "").includes("API_KEY_INVALID")) return { error: "not_connected" };
    return { error: "failed" };
  }

  // Join the answer's text parts (skipping any thinking summary) and check its shape.
  const parts: { text?: string; thought?: boolean }[] = body?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter((p) => !p.thought && p.text).map((p) => p.text).join("");
  try {
    const parsed = ScanSchema.safeParse(JSON.parse(text));
    if (parsed.success) return { answer: parsed.data };
    console.error("[scan] Gemini answer had the wrong shape", parsed.error.issues.slice(0, 3));
  } catch {
    console.error("[scan] Gemini answer was not JSON");
  }
  return "busy"; // a garbled answer: let the next model try
}
