import { z } from "zod";
import { mealSlots, type Targets } from "./nutrition";
import { label } from "./options";
import type { Profile } from "./types";

/** Server-side validation of the profile the browser sends. */
export const ProfileSchema = z.object({
  sex: z.enum(["m", "f"]),
  age: z.coerce.number().min(18).max(90),
  h: z.coerce.number().min(120).max(230),
  w: z.coerce.number().min(30).max(250),
  act: z.enum(["1.2", "1.375", "1.55", "1.725"]),
  goal: z.enum(["lose", "cut", "keep", "gain"]),
  days: z.enum(["7", "14", "30", "60", "90"]),
  diet: z.enum(["veg", "egg", "non", "vegan", "jain"]),
  cuisine: z.string().max(20).optional(),
  mix: z.enum(["both", "indian", "world"]).default("both"),
  shops: z.array(z.string().max(40)).max(20).default([]),
  fruit: z.array(z.string().max(40)).max(20).default([]),
  style: z.enum(["balanced", "protein", "lowcarb"]),
  prot: z.array(z.string().max(40)).max(20),
  grain: z.array(z.string().max(40)).max(20),
  veg: z.array(z.string().max(40)).max(20),
  avoid: z.array(z.string().max(40)).max(20),
  meals: z.enum(["3", "4", "5"]),
  cook: z.enum(["15", "30", "45"]),
  budget: z.enum(["low", "mid", "any"]),
  health: z.array(z.string().max(40)).max(10).default([]),
});

/** What the model returns for one meal (structured output). */
export const AiMealSchema = z.object({
  slot: z.string(),
  name: z.string().describe("Short dish name as an Indian home cook would say it, e.g. 'Moong dal chilla with mint chutney'"),
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  plate: z.object({ veg: z.number(), grain: z.number(), protein: z.number() }).describe("Percent of the plate"),
  timeMin: z.number(),
  ingredients: z.array(z.object({ item: z.string(), qty: z.string() })),
  steps: z.array(z.string()),
});
export const AiDaySchema = z.object({ meals: z.array(AiMealSchema), tip: z.string() });
export type AiMeal = z.infer<typeof AiMealSchema>;

const dietText = (p: Profile) =>
  label("diet", p.diet) +
  (p.diet === "jain" ? " (no onion, garlic, potato or other root vegetables)" : "") +
  (p.diet === "vegan" ? " (no dairy, eggs, meat or honey)" : "");

const MIX_TEXT = { both: "a mix of Indian and international dishes (for example shakshuka, burrito bowls, stir-fries, pasta, Thai curries)", indian: "mostly Indian dishes from any region", world: "mostly international dishes, with the occasional Indian one" } as const;
const COOK_TEXT: Record<string, string> = { "15": "quick and easy, under 20 minutes", "30": "medium, 20 to 40 minutes", "45": "happy to cook, 40 minutes or more is fine" };

export const SYSTEM_PROMPT = `You are a careful nutrition planner for people cooking at home in India. You plan realistic meals, Indian and international, that people in an Indian city can buy, cook and enjoy. International dishes must use ingredients Indian supermarkets and delivery apps stock. Write in Indian English. Follow the Harvard Healthy Eating Plate: in main meals about half vegetables and fruit, a quarter whole grains and a quarter healthy protein; small amounts of healthy oil; water, tea or coffee rather than sugary drinks; limit refined grains, processed meat and butter. Use realistic home portions in grams, cups or pieces, and nutrition numbers that are realistic for the stated quantities. Never include an ingredient the person said to avoid, and respect their diet strictly.`;

export function profileText(p: Profile, t: Targets): string {
  const slots = mealSlots(p.meals, t.kcal).map((s) => `${s.slot} ~${s.kcal} kcal`).join(", ");
  return `Person: ${p.sex === "f" ? "female" : "male"}, ${p.age} years, ${p.h} cm, ${p.w} kg. Goal: ${label("goal", p.goal)}${p.goal === "cut" ? " (fat loss: make every meal protein-rich and filling, with lean proteins, dals and vegetables, and little oil)" : ""}. Diet: ${dietText(p)}. Recipes: ${MIX_TEXT[p.mix ?? "both"]}. Plan style: ${label("style", p.style)}.
Daily target: ${t.kcal} kcal, protein ${t.protein} g, carbs about ${t.carbs} g, fat about ${t.fat} g. Meals: ${slots}.
Ingredients they like. Proteins: ${p.prot.join(", ") || "any suitable"}; grains: ${p.grain.join(", ") || "any whole grain"}; vegetables: ${p.veg.join(", ") || "any seasonal"}; fruits: ${(p.fruit ?? []).join(", ") || "any seasonal"}.${p.shops?.length ? ` They shop at ${p.shops.join(", ")}: use ingredients these shops usually stock.` : ""}
Avoid completely: ${p.avoid.join(", ") || "nothing"}. Cooking: ${COOK_TEXT[p.cook] ?? `up to ${p.cook} minutes`} per meal; keep recipes simple, with few steps. Budget: ${label("budget", p.budget)}.${p.health.length ? `\nHealth notes: ${p.health.join(", ")}. Keep the plan gentle and conventional; do not give medical advice.` : ""}`;
}

export function dayPrompt(p: Profile, t: Targets, dayN: number): string {
  return `Create the meals for day ${dayN} of a ${p.days}-day plan; vary dishes from what a typical earlier day would have.
${profileText(p, t)}
Return exactly these slots in order: ${mealSlots(p.meals, t.kcal).map((s) => s.slot).join(", ")}.
The day's total must be within 5% of ${t.kcal} kcal and reach the protein target. Give 3–6 short, clear cooking steps per meal. Add one short practical tip for today.`;
}

export function swapPrompt(p: Profile, t: Targets, slot: string, kcal: number, protein: number, exclude: string[]): string {
  return `${profileText(p, t)}
Replace only the "${slot}" meal with one new meal. It must be a different dish from: ${exclude.join("; ")}. Keep it near ${kcal} kcal and ${protein} g protein. Give 3–6 short, clear cooking steps. Return a single-meal day: one entry in "meals" and a short tip.`;
}
