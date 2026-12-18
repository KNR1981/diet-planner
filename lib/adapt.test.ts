import { describe, expect, it } from "vitest";
import { FACTOR_RANGE, learnBurn } from "./adapt";
import { KCAL_PER_KG_FAT, targets, type BodyInput } from "./nutrition";
import type { DayLog } from "./types";

const P: BodyInput = { sex: "f", age: 30, h: 160, w: 70, act: "1.375", goal: "lose", style: "balanced" };
const FORMULA = targets(P).tdee; // 1910
const TARGET = targets(P).kcal; // 1410

const date = (i: number) => new Date(Date.UTC(2026, 10, 20 + i)).toISOString().slice(0, 10);
const TODAY = date(21);

/**
 * A person whose real burn is `realBurn`, eating `eat` a day for 22 days,
 * weighing in every `every` days. `noise` adds a ± swing to alternate weigh-ins.
 */
function simulate({ realBurn, eat = TARGET, every = 2, noise = 0, logged = () => true, workout = 0 }: {
  realBurn: number; eat?: number; every?: number; noise?: number; logged?: (i: number) => boolean; workout?: number;
}) {
  const days: Record<string, DayLog> = {};
  let kg = 70;
  for (let i = 0; i <= 21; i++) {
    const d: DayLog = { date: date(i), plan: null, food: [], moves: [], ate: [] };
    d.food.push({ name: "day", kcal: logged(i) ? eat : 300, protein: 0, src: "manual" });
    if (workout) d.moves.push({ name: "walk", min: 30, kcal: workout });
    if (i % every === 0) d.weight = Math.round((kg + (i % (2 * every) === 0 ? noise : -noise)) * 10) / 10;
    days[d.date] = d;
    // Real eating is `eat` every day, logged or not.
    kg += (eat + 0 - (realBurn + workout)) / KCAL_PER_KG_FAT;
  }
  return days;
}

describe("learning the real burn from weigh-ins", () => {
  it("asks for more weigh-ins first", () => {
    const days = simulate({ realBurn: 1700, every: 10 });
    const r = learnBurn(P, days, TODAY);
    expect(r.status).toBe("need-data");
    if (r.status === "need-data") expect(r.next).toMatch(/Weigh in 1 more time/);
  });

  it("finds a burn lower than the formula", () => {
    const r = learnBurn(P, simulate({ realBurn: 1700 }), TODAY);
    expect(r.status).toBe("ready");
    if (r.status !== "ready") return;
    expect(FORMULA).toBe(1910);
    expect(Math.abs(r.learnedBurn - 1700)).toBeLessThan(25);
    expect(r.worthUpdating).toBe(true);
    expect(r.ratePerWeek).toBeLessThan(0);
  });

  it("matches the formula when the formula was right", () => {
    const r = learnBurn(P, simulate({ realBurn: FORMULA }), TODAY);
    if (r.status !== "ready") throw new Error(r.status);
    expect(Math.abs(r.factor - 1)).toBeLessThan(0.02);
    expect(r.worthUpdating).toBe(false);
  });

  it("is not thrown by water swings on the scale", () => {
    const r = learnBurn(P, simulate({ realBurn: 1700, noise: 0.4 }), TODAY);
    if (r.status !== "ready") throw new Error(r.status);
    expect(Math.abs(r.learnedBurn - 1700)).toBeLessThan(80);
  });

  it("leaves out days without the food logged", () => {
    const r = learnBurn(P, simulate({ realBurn: 1700, logged: (i) => i % 3 !== 0 }), TODAY);
    if (r.status !== "ready") throw new Error(r.status);
    expect(r.avgEaten).toBe(TARGET);
    expect(r.loggedDays).toBeLessThan(22);
    // Fewer logged days = less trust, so it moves only part of the way.
    expect(r.learnedBurn).toBeGreaterThan(1700);
    expect(r.learnedBurn).toBeLessThan(FORMULA);
  });

  it("counts workouts separately from the normal burn", () => {
    const r = learnBurn(P, simulate({ realBurn: 1700, workout: 200 }), TODAY);
    if (r.status !== "ready") throw new Error(r.status);
    expect(Math.abs(r.learnedBurn - 1700)).toBeLessThan(25);
  });

  it("never moves more than 20%, and flags data that looks off", () => {
    const r = learnBurn(P, simulate({ realBurn: 900 }), TODAY);
    if (r.status !== "ready") throw new Error(r.status);
    expect(r.factor).toBe(FACTOR_RANGE.min);
    expect(r.unusual).toBe(true);
  });

  it("warns when weight drops more than 1% a week", () => {
    const r = learnBurn(P, simulate({ realBurn: 3000, eat: 1410 }), TODAY);
    if (r.status !== "ready") throw new Error(r.status);
    expect(r.tooFast).toBe(true);
  });

  it("feeds into targets, still within the safety rules", () => {
    const t = targets({ ...P, burnFactor: 0.85 });
    expect(Math.abs(t.tdee - FORMULA * 0.85)).toBeLessThanOrEqual(1);
    expect(t.kcal).toBeGreaterThanOrEqual(1200);
    expect(t.deficit).toBeLessThanOrEqual(500);
    // A broken value can't push the burn past ±20%.
    expect(targets({ ...P, burnFactor: 5 }).tdee).toBe(targets({ ...P, burnFactor: 1.2 }).tdee);
    expect(targets({ ...P, burnFactor: 0 }).tdee).toBe(FORMULA);
  });
});
