import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { targets } from "@/lib/nutrition";
import { AiDaySchema, dayPrompt, ProfileSchema, swapPrompt, SYSTEM_PROMPT } from "@/lib/planPrompt";
import type { Profile } from "@/lib/types";

// The API key stays on the server: this route is the only place the SDK is used.
const MODEL = "claude-opus-5-5";

const BodySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("day"), profile: ProfileSchema, dayN: z.number().int().min(1).max(90) }),
  z.object({
    mode: z.literal("swap"),
    profile: ProfileSchema,
    slot: z.string().max(40),
    kcal: z.number().min(50).max(2500),
    protein: z.number().min(0).max(200),
    exclude: z.array(z.string().max(120)).max(8),
  }),
]);

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const body = parsed.data;
  const profile = body.profile as Profile;
  const t = targets(profile); // recompute on the server; never trust client targets

  const prompt =
    body.mode === "day"
      ? dayPrompt(profile, t, body.dayN)
      : swapPrompt(profile, t, body.slot, body.kcal, body.protein, body.exclude);

  try {
    const res = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // Server-side fallback: if the model declines, the API reruns the request on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(AiDaySchema) },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }],
    });
    if (res.stop_reason === "refusal") return Response.json({ error: "refused" }, { status: 502 });
    const out = res.parsed_output;
    if (!out || !out.meals.length) return Response.json({ error: "incomplete" }, { status: 502 });
    return Response.json(out);
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError)
      return Response.json({ error: "ai_not_configured" }, { status: 503 });
    if (err instanceof Anthropic.RateLimitError) return Response.json({ error: "rate_limited" }, { status: 429 });
    if (err instanceof Anthropic.APIError) {
      console.error("[plan] Anthropic API error", err.status, err.message);
      return Response.json({ error: "ai_error" }, { status: 502 });
    }
    // Missing credentials surface as a plain Error from the SDK constructor/request.
    console.error("[plan]", err instanceof Error ? err.message : err);
    return Response.json({ error: "ai_not_configured" }, { status: 503 });
  }
}
