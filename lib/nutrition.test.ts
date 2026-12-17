import { describe, expect, it } from "vitest";
import {
  bmr, dayBalance, mealSlots, planDay, projectedLossKg, targets, validateBody, workoutBurn,
  type BodyInput,
} from "./nutrition";

const base: BodyInput = { sex: "m", age: 22, h: 172, w: 72, act: "1.375", goal: "lose", style: "balanced" };

describe("bmr", () => {
  it("matches Mifflin-St Jeor for men and women", () => {
    expect(bmr("m", 72, 172, 22)).toBe(1690); // 720 + 1075 − 110 + 5
    expect(bmr("f", 60, 160, 30)).toBe(1289); // 600 + 1000 − 150 − 161
  });
});

describe("targets", () => {
  it("caps the deficit at 500 kcal", () => {
    const t = targets({ ...base, act: "1.725" }); // tdee ≈ 2915
    expect(t.tdee - t.kcal).toBe(500);
    expect(t.capped).toBe(false);
  });

  it("uses 20% when that is smaller than 500", () => {
    const t = targets({ ...base, sex: "f", w: 55, h: 160, age: 25, act: "1.375" }); // tdee ≈ 1786
    expect(t.deficit).toBeLessThan(500);
    expect(t.kcal).toBe(Math.round(t.tdee * 0.8));
  });

  it("never goes below the floor for women (1,200) or men (1,500)", () => {
    const f = targets({ ...base, sex: "f", w: 45, h: 150, age: 60, act: "1.2" });
    expect(f.kcal).toBeGreaterThanOrEqual(Math.min(1200, f.tdee));
    expect(f.capped).toBe(true);
    const m = targets({ ...base, w: 50, h: 155, age: 70, act: "1.2" });
    expect(m.kcal).toBeGreaterThanOrEqual(Math.min(1500, m.tdee));
  });

  it("does not ask anyone to eat above maintenance to lose weight", () => {
    const t = targets({ ...base, sex: "f", w: 40, h: 145, age: 80, act: "1.2" }); // tdee < 1200
    expect(t.kcal).toBe(t.tdee);
    expect(t.deficit).toBe(0);
  });

  it("adds 300 kcal for muscle gain and keeps maintenance for keep", () => {
    const g = targets({ ...base, goal: "gain" });
    expect(g.kcal - g.tdee).toBe(300);
    const k = targets({ ...base, goal: "keep" });
    expect(k.kcal).toBe(k.tdee);
  });

  it("sets protein per kg by goal and style", () => {
    expect(targets(base).protein).toBe(Math.round(72 * 1.6));
    expect(targets({ ...base, goal: "keep" }).protein).toBe(Math.round(72 * 1.2));
    expect(targets({ ...base, style: "protein" }).protein).toBe(Math.round(72 * 1.6 * 1.1));
  });

  it("low calorie, high protein: same safe deficit as lose, 2 g protein per kg", () => {
    const lose = targets(base), cut = targets({ ...base, goal: "cut" });
    expect(cut.kcal).toBe(lose.kcal);
    expect(cut.deficit).toBeLessThanOrEqual(500);
    expect(cut.protein).toBe(Math.round(72 * 2.0));
    expect(Math.abs(cut.protein * 4 + cut.carbs * 4 + cut.fat * 9 - cut.kcal)).toBeLessThan(10);
    // Never below the floor, and never below maintenance when maintenance is under it.
    const small = targets({ ...base, goal: "cut", sex: "f", w: 45, h: 150, age: 50, act: "1.2" });
    expect(small.kcal).toBeGreaterThanOrEqual(Math.min(1200, small.tdee));
    expect(small.deficit).toBeGreaterThanOrEqual(0);
    const mid = targets({ ...base, goal: "cut", sex: "f", w: 55, h: 155, age: 40, act: "1.2" });
    expect(mid.kcal).toBeGreaterThanOrEqual(1200);
  });

  it("keeps protein at the usual level with a kidney condition", () => {
    expect(targets({ ...base, goal: "cut", health: ["kidney"] }).protein).toBe(Math.round(72 * 1.6));
    expect(targets({ ...base, goal: "cut", style: "protein", health: ["kidney"] }).protein).toBe(Math.round(72 * 1.6));
  });

  it("macros add up to roughly the calorie target", () => {
    const t = targets(base);
    expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal)).toBeLessThan(10);
  });
});

describe("validateBody", () => {
  it("rejects under-18s and silly numbers", () => {
    expect(validateBody({ age: 17, h: 170, w: 70 })).toHaveLength(1);
    expect(validateBody({ age: 30, h: 50, w: 900 })).toHaveLength(2);
    expect(validateBody({ age: "", h: 170, w: 70 })).toHaveLength(1);
    expect(validateBody({ age: 18, h: 170, w: 70 })).toEqual([]);
  });
});

describe("helpers", () => {
  it("splits the day across meal slots", () => {
    const s = mealSlots("4", 2000);
    expect(s.map((x) => x.slot)).toEqual(["Breakfast", "Lunch", "Evening snack", "Dinner"]);
    expect(s.reduce((a, x) => a + x.kcal, 0)).toBe(2000);
  });

  it("workout burn is (MET − 1) × kg × hours", () => {
    expect(workoutBurn(4.3, 70, 30)).toBe(116);
    expect(workoutBurn(0.5, 70, 30)).toBe(0);
  });

  it("balance and fat estimate", () => {
    expect(dayBalance(2200, 200, 1630)).toEqual({ balance: 770, isDeficit: true, fatGrams: 100 });
    expect(dayBalance(2000, 0, 2500)).toEqual({ balance: -500, isDeficit: false, fatGrams: 0 });
  });

  it("projected loss and plan day", () => {
    expect(projectedLossKg(500, 77)).toBeCloseTo(5);
    expect(projectedLossKg(-300, 30)).toBe(0);
    expect(planDay("2026-12-01", "2026-12-16", 30)).toBe(16);
    expect(planDay("2026-12-01", "2027-03-01", 30)).toBe(30);
    expect(planDay(undefined, "2026-12-16", 30)).toBe(1);
  });
});
