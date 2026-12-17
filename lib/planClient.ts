"use client";

import { targets } from "./nutrition";
import { matchPhoto } from "./photos";
import type { AiMeal } from "./planPrompt";
import { libraryPlan, librarySwap } from "./recipes";
import type { DayPlan, Meal, Profile } from "./types";

const n = (x: unknown, d = 0) => (Number.isFinite(Number(x)) ? Math.round(Number(x)) : d);

function fromAi(m: AiMeal, slot: string | undefined, p: Profile): Meal {
  const name = String(m.name || "Meal");
  return {
    slot: slot || String(m.slot || "Meal"),
    name,
    kcal: n(m.kcal),
    protein: n(m.protein),
    carbs: n(m.carbs),
    fat: n(m.fat),
    plate: { veg: n(m.plate?.veg, 50), grain: n(m.plate?.grain, 25), protein: n(m.plate?.protein, 25) },
    timeMin: n(m.timeMin, 20),
    ingredients: (m.ingredients ?? []).map((x) => ({ item: String(x.item || ""), qty: String(x.qty || "") })).filter((x) => x.item),
    steps: (m.steps ?? []).map(String),
    photo: matchPhoto(name, p.diet),
  };
}

const ERR: Record<string, string> = {
  ai_not_configured: "The AI isn’t set up on this server yet, so these are built-in recipes.",
  rate_limited: "The AI is busy right now. These are built-in recipes; try again in a minute.",
  refused: "The AI couldn’t plan this one, so these are built-in recipes.",
};

async function callPlan(body: object): Promise<{ meals: AiMeal[]; tip: string } | { error: string }> {
  try {
    const r = await fetch("/api/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(j.meals)) return { error: j.error || "ai_error" };
    return j;
  } catch {
    return { error: "offline" };
  }
}

export async function makeDayPlan(p: Profile, dayN: number): Promise<{ plan: DayPlan; note: string }> {
  const r = await callPlan({ mode: "day", profile: p, dayN });
  if ("meals" in r) {
    return { plan: { src: "ai", tip: r.tip || "", meals: r.meals.map((m) => fromAi(m, undefined, p)) }, note: "" };
  }
  return { plan: libraryPlan(p, targets(p), dayN), note: ERR[r.error] ?? "Couldn’t reach the AI, so these are built-in recipes." };
}

export async function swapMeal(p: Profile, plan: DayPlan, i: number): Promise<{ meal: Meal; note: string }> {
  const m = plan.meals[i];
  if (plan.src === "ai") {
    const r = await callPlan({ mode: "swap", profile: p, slot: m.slot, kcal: m.kcal, protein: m.protein, exclude: plan.meals.map((x) => x.name) });
    if ("meals" in r && r.meals[0]) return { meal: fromAi(r.meals[0], m.slot, p), note: "" };
    return { meal: librarySwap(p, m, plan.meals), note: ERR[("error" in r && r.error) || ""] ?? "Swapped with a built-in recipe." };
  }
  return { meal: librarySwap(p, m, plan.meals), note: "" };
}
