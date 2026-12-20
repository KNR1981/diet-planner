import { describe, expect, it } from "vitest";
import { targets } from "./nutrition";
import { scaleQty } from "./quantity";
import { foodsIn, nutritionOf } from "./foods";
import { OPTS } from "./options";
import { avoidsAll, BOOSTERS, matchesFilter, boostersFor, COOK_LIMIT, libraryPlan, LIB, librarySwap, recipeById, recipeId } from "./recipes";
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

  it("works out every recipe's nutrition from its ingredient weights", () => {
    const RANGE = { b: [250, 600], l: [400, 700], d: [350, 700], s: [120, 300] } as const;
    for (const r of LIB) {
      const n = nutritionOf(r.g);
      expect([r.k, r.p, r.c, r.f], r.n).toEqual([n.k, n.p, n.c, n.f]);
      // Energy = 4p + 4c + 9f + 2 × fibre, so it sits just above the macro sum.
      const macros = r.p * 4 + r.c * 4 + r.f * 9;
      expect(r.k - macros, r.n).toBeGreaterThanOrEqual(-6);
      expect(r.k - macros, r.n).toBeLessThanOrEqual(2 * n.fib + 6);
      // A realistic single portion for the meal.
      expect(r.k, r.n).toBeGreaterThanOrEqual(RANGE[r.t][0]);
      expect(r.k, r.n).toBeLessThanOrEqual(RANGE[r.t][1]);
      expect(r.pl[0] + r.pl[1] + r.pl[2], r.n).toBe(100);
    }
  });

  it("lists every weighed food in the diets the recipe says it suits", () => {
    for (const r of LIB) {
      const kinds = new Set(foodsIn(r.g).map((x) => x.diet));
      if (r.ok.includes("vegan")) expect([...kinds].every((k) => k === "plant"), r.n).toBe(true);
      if (r.ok.includes("veg") || r.ok.includes("jain")) expect(kinds.has("egg") || kinds.has("meat"), r.n).toBe(false);
      if (r.ok.includes("egg")) expect(kinds.has("meat"), r.n).toBe(false);
      if (r.ok.includes("jain")) expect(foodsIn(r.g).some((x) => x.root), r.n).toBe(false);
      if (r.ok.includes("jain") || r.ok.includes("vegan")) expect("honey" in r.g, r.n).toBe(false);
    }
  });

  it("never plans a food the person avoids, for every single avoid choice and diet", () => {
    for (const avoid of OPTS.avoid.map((o) => o.v))
      for (const diet of ["veg", "egg", "non", "vegan", "jain"] as const)
        for (const meals of ["3", "5"] as const)
          for (let day = 0; day < 8; day++)
            for (const m of libraryPlan({ ...base, diet, meals, avoid: [avoid] }, targets(base), day).meals) {
              const r = LIB.find((x) => x.n === m.name)!;
              expect(avoidsAll(r, [avoid]), `${diet} avoiding ${avoid}: ${r.n}`).toBe(true);
            }
  });

  it("favours the foods the person picked", () => {
    const likesChicken = names({ ...base, diet: "non", prot: ["chicken"], grain: [], veg: [] });
    const any = names({ ...base, diet: "non", prot: [], grain: [], veg: [] });
    const share = (rs: typeof LIB) => rs.filter((r) => "chicken" in r.g || "chickenBreast" in r.g).length / rs.length;
    expect(share(likesChicken)).toBeGreaterThan(share(any));
  });

  it("puts protein-rich dishes first for low calorie, high protein", () => {
    const avg = (rs: typeof LIB) => rs.reduce((a, r) => a + r.p / r.k, 0) / rs.length;
    const cut = names({ ...base, goal: "cut", prot: [], grain: [], veg: [] });
    const lose = names({ ...base, goal: "lose", prot: [], grain: [], veg: [] });
    expect(avg(cut)).toBeGreaterThan(avg(lose));
  });

  it("filters the recipe list by what each dish is", () => {
    const of = (f: Parameters<typeof matchesFilter>[1]) => LIB.filter((r) => matchesFilter(r, f));
    const meatWords = /chicken|fish|mutton|prawn/i;
    expect(of("non").length).toBeGreaterThan(0);
    expect(of("non").every((r) => meatWords.test(r.n))).toBe(true);
    expect(of("veg").some((r) => meatWords.test(r.n) || /egg|omelette|shakshuka/i.test(r.n))).toBe(false);
    expect(of("egg").every((r) => /egg|omelette|shakshuka/i.test(r.n))).toBe(true);
    expect(of("veg").length + of("egg").length + of("non").length).toBe(LIB.length);
    expect(of("all")).toHaveLength(LIB.length);
  });

  it("keeps 'Indian and world' mostly Indian", () => {
    let world = 0, all = 0;
    for (let day = 0; day < 28; day++)
      for (const m of libraryPlan({ ...base, mix: "both" }, targets(base), day).meals) {
        all++;
        if (LIB.find((r) => r.n === m.name)!.w) world++;
      }
    expect(world / all).toBeLessThanOrEqual(0.3);
    expect(world).toBeGreaterThan(0);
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

describe("foods they ticked", () => {
  const breakfasts = (p: Profile) => Array.from({ length: 30 }, (_, d) => recipeById(recipeId({ n: libraryPlan(p, targets(p), d + 1).meals[0].name }))!);
  const oatDays = (p: Profile) => breakfasts(p).filter((r) => "oats" in r.g).length;
  const picky: Profile = { ...base, grain: ["brown rice", "roti", "oats"], cook: "15" };

  it.each(["lose", "cut"] as const)("serves oats to someone who ticked them, even with only Indian dishes (%s)", (goal) => {
    expect(oatDays({ ...picky, goal, mix: "indian" })).toBeGreaterThanOrEqual(5);
    expect(oatDays({ ...picky, goal, mix: "both" })).toBeGreaterThan(oatDays({ ...picky, goal, mix: "both", grain: ["brown rice", "roti"] }));
  });

  it("still never serves oats to someone avoiding gluten", () => {
    expect(oatDays({ ...picky, mix: "indian", avoid: ["gluten"] })).toBe(0);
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
