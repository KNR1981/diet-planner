import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { SCAN_SYSTEM, SCAN_USER, ScanSchema } from "@/lib/scanPrompt";

// The API key stays on the server: the web and phone apps send the photo here.
const MODEL = "claude-opus-5-5";

const BodySchema = z.object({
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  // A shrunk photo (about 1024 px on its long side) is well under this.
  data: z.string().min(100).max(6_000_000),
});

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

// The phone app calls this route from another origin on the home network.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 400);
  const { mediaType, data } = parsed.data;

  try {
    const res = await getClient().beta.messages.parse({
      model: MODEL,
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
    if (res.stop_reason === "refusal") return json({ error: "failed" }, 502);
    const out = res.parsed_output;
    if (!out) return json({ error: "failed" }, 502);
    if (!out.isFood || !out.items.length) return json({ error: "not_food" }, 422);
    const items = out.items.map((x) => {
      const lo = Math.max(0, Math.round(Math.min(x.kcalLow, x.kcalHigh)));
      return { ...x, kcalLow: lo, kcalHigh: Math.max(lo, Math.round(x.kcalHigh)), protein: Math.max(0, Math.round(x.protein)), carbs: Math.max(0, Math.round(x.carbs)), fat: Math.max(0, Math.round(x.fat)) };
    });
    return json({ result: { items, confidence: out.confidence, note: out.note } });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError)
      return json({ error: "not_connected" }, 503);
    if (err instanceof Anthropic.RateLimitError) return json({ error: "failed" }, 429);
    if (err instanceof Anthropic.APIError) {
      console.error("[scan] Anthropic API error", err.status, err.message);
      return json({ error: "failed" }, 502);
    }
    // Missing credentials surface as a plain Error from the SDK.
    console.error("[scan]", err instanceof Error ? err.message : err);
    return json({ error: "not_connected" }, 503);
  }
}
