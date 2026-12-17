import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { geminiScan } from "@/lib/scanGemini";
import { SCAN_SYSTEM, SCAN_USER, ScanSchema, type ScanAnswer } from "@/lib/scanPrompt";

/**
 * Photo check. Keys stay on the server (.env.local): GEMINI_API_KEY (Google's
 * free tier) is used when set, otherwise ANTHROPIC_API_KEY (Claude).
 */
const CLAUDE_MODEL = "claude-opus-5-5";

const BodySchema = z.object({
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  // A shrunk photo (about 1024 px on its long side) is well under this.
  data: z.string().min(100).max(6_000_000),
});

// The phone app calls this route from another origin on the home network.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

type Outcome = { answer: ScanAnswer } | { error: "not_connected" | "limit" | "failed" };

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 400);
  const { mediaType, data } = parsed.data;

  const gemini = process.env.GEMINI_API_KEY?.trim();
  const out: Outcome = gemini
    ? await geminiScan(gemini, mediaType, data)
    : process.env.ANTHROPIC_API_KEY?.trim()
      ? await claudeScan(mediaType, data)
      : { error: "not_connected" };

  if ("error" in out) {
    const status = out.error === "not_connected" ? 503 : out.error === "limit" ? 429 : 502;
    return json({ error: out.error }, status);
  }
  const a = out.answer;
  if (!a.isFood || !a.items.length) return json({ error: "not_food" }, 422);
  const n = (x: number) => Math.max(0, Math.round(Number(x) || 0));
  const items = a.items.map((x) => {
    const lo = n(Math.min(x.kcalLow, x.kcalHigh));
    return { name: x.name, portion: x.portion, kcalLow: lo, kcalHigh: Math.max(lo, n(x.kcalHigh)), protein: n(x.protein), carbs: n(x.carbs), fat: n(x.fat) };
  });
  return json({ result: { items, confidence: a.confidence, note: a.note } });
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

async function claudeScan(mediaType: z.infer<typeof BodySchema>["mediaType"], data: string): Promise<Outcome> {
  try {
    const res = await getClient().beta.messages.parse({
      model: CLAUDE_MODEL,
      max_tokens: 8000,
      // Server-side fallback: if the model declines, the API reruns the request on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(ScanSchema) },
      system: SCAN_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data } },
            { type: "text", text: SCAN_USER },
          ],
        },
      ],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { error: "failed" };
    return { answer: res.parsed_output };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) return { error: "not_connected" };
    if (err instanceof Anthropic.RateLimitError) return { error: "limit" };
    console.error("[scan] Claude error", err instanceof Error ? err.message : err);
    return { error: "failed" };
  }
}
