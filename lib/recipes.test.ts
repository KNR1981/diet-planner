import { describe, expect, it } from "vitest";
import { targets } from "./nutrition";
import { scaleQty } from "./quantity";
import { BOOSTERS, boostersFor, COOK_LIMIT, libraryPlan, LIB, librarySwap, recipeById, recipeId } from "./recipes";
import type { Diet, Meal, Profile } from "./types";

/** kcal taken by a protein side on this meal (0 if none). */
function sideKcal(m: Meal): number {
  const side = m.ingredients.find((x) => x.item.endsWith("(protein side)"));
  const b = side && BOOSTERS.find((x) => x.item === side.item);
  if (!b || !side) return 0;
  return (Number.parseFloat(side.qty) / Number.parseFloat(b.qty)) * b.kcal;
}

const base: Profile = {
  sex: "m", age: 22, h: 172, w: 72, act: "1.375", goal: "lose", days: "30", diet: "veg", cuisine: "south",
  style: "balanced", prot: ["paneer", "dal", "curd"], grain: ["millets"], veg: ["spinach"], avoid: [],
  meals: "4", cook: "30", budget: "mid", health: [],
};

const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);

describe("libraryPlan", () => {
  const diets: Diet[] = ["veg", "egg", "non", "vegan", "jain"];

  it.each(diets)("keeps calories on target and gets near the protein target (%s)", (diet) => {
    for (const meals of ["3", "4", "5"] as const) {
      for (let day = 1; day <= 7; day++) {
        const p = { ...base, diet, meals };
        const t = targets(p);
        const plan = libraryPlan(p, t, day);
        const kcal = sum(plan.meals.map((m) => m.kcal));
        const prot = sum(plan.meals.map((m) => m.protein));
        expect(Math.abs(kcal - t.kcal)).toBeLessThanOrEqual(5);
        expect(prot).toBeGreaterThanOrEqual(Math.round(t.protein * 0.9));
      }
    }
  });

  it("scales ingredient quantities to the portion", () => {
    const p = { ...base, goal: "gain" as const };
    const plan = libraryPlan(p, targets(p), 1);
    // A meal can land within 5% of its listed portion (scale rounds to 1), but not the whole day.
    expect(plan.meals.some((m) => m.scale !== 1)).toBe(true);
    for (const m of plan.meals) {
      const r = LIB.find((x) => x.n === m.name)!;
      expect(m.ingredients[0].qty).toBe(scaleQty(r.i[0][1], (m.kcal - sideKcal(m)) / r.k));
    }
  });

  it("respects foods to avoid when adding protein sides", () => {
    const p = { ...base, avoid: ["dairy", "soy"] };
    expect(boostersFor(p)).toHaveLength(0);
    const plan = libraryPlan(p, targets(p), 1);
    for (const m of plan.meals)
      expect(m.ingredients.some((x) => /yogurt|curd \(protein|soya|tofu \(protein/i.test(x.item) && x.item.includes("protein side"))).toBe(false);
  });

  it("puts the person's own protein choices first", () => {
    expect(boostersFor({ diet: "non", avoid: [], prot: ["chicken"] })[0].pref).toBe("chicken");
    expect(boostersFor({ diet: "vegan", avoid: [], prot: [] }).map((b) => b.pref)).toEqual(["soya", "tofu"]);
  });

  it("adds no protein sides for a kidney condition", () => {
    const p = { ...base, health: ["kidney"] };
    const plan = libraryPlan(p, targets(p), 1);
    expect(plan.meals.flatMap((m) => m.ingredients).some((x) => x.item.includes("protein side"))).toBe(false);
  });
});

describe("recipe choice", () => {
  const names = (p: Profile) => {
    const out = new Set<string>();
    for (let day = 0; day < 14; day++) for (const m of libraryPlan(p, targets(p), day).meals) out.add(m.name);
    return [...out].map((n) => LIB.find((r) => r.n === n)!);
  };

  it("uses only world recipes when asked, and only Indian ones when asked", () => {
    expect(names({ ...base, mix: "world" }).every((r) => r.w)).toBe(true);
    expect(names({ ...base, mix: "indian" }).every((r) => !r.w)).toBe(true);
  });

  it("mixes both by default", () => {
    const rs = names({ ...base, cook: "45" });
    expect(rs.some((r) => r.w)).toBe(true);
    expect(rs.some((r) => !r.w)).toBe(true);
  });

  it("keeps quick cooks to recipes under 20 minutes where it can", () => {
    expect(names({ ...base, cook: "15" }).every((r) => r.m <= COOK_LIMIT["15"])).toBe(true);
  });

  it("never gives a world recipe that breaks the diet", () => {
    for (const diet of ["veg", "vegan", "jain"] as const)
      for (const r of names({ ...base, diet, mix: "world" })) expect(r.ok, r.n).toContain(diet);
  });

  it("gives every recipe calories that match its protein, carbs and fat", () => {
    for (const r of LIB) {
      const fromMacros = r.p * 4 + r.c * 4 + r.f * 9;
      expect(Math.abs(fromMacros - r.k) / r.k, r.n).toBeLessThanOrEqual(0.06);
      expect(r.pl[0] + r.pl[1] + r.pl[2], r.n).toBe(100);
    }
  });

  it("has a unique name for every recipe", () => {
    expect(new Set(LIB.map((r) => recipeId(r))).size).toBe(LIB.length);
  });

  it("keeps Jain recipes free of onion, garlic and root vegetables", () => {
    const banned = /\b(onion|garlic|potato|carrot|ginger|beetroot|radish|sweet potato)\b/i;
    for (const r of LIB.filter((x) => x.ok.includes("jain")))
      for (const [item] of r.i) expect(banned.test(item), `${r.n}: ${item}`).toBe(false);
  });

  it("finds every recipe by its id", () => {
    for (const r of LIB) expect(recipeById(recipeId(r))).toBe(r);
  });
});

describe("librarySwap", () => {
  it("swaps to a different dish with the same calories and similar protein", () => {
    const p = base;
    const plan = libraryPlan(p, targets(p), 1);
    const lunch = plan.meals[1];
    const s = librarySwap(p, lunch, plan.meals);
    expect(s.name).not.toBe(lunch.name);
    expect(s.kcal).toBe(lunch.kcal);
    expect(s.protein).toBeGreaterThanOrEqual(lunch.protein - 5);
  });
});
