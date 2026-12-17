import { describe, expect, it } from "vitest";
import { authMessage, mergeSaved, type SavedData } from "./account";
import type { DayLog } from "./types";

const day = (date: string, kcal: number): DayLog => ({ date, plan: null, food: [{ name: "x", kcal, protein: 0, carbs: 0, fat: 0, src: "manual" } as DayLog["food"][number]], moves: [], ate: [] });
const profile = (w: number) => ({ w }) as unknown as SavedData["profile"];

describe("sync merge", () => {
  it("keeps this device's data when the account is empty", () => {
    const local: SavedData = { profile: profile(70), days: { "2026-12-17": day("2026-12-17", 300) } };
    expect(mergeSaved(local, null)).toBe(local);
    expect(mergeSaved(local, { profile: null, days: {} })).toBe(local);
  });

  it("uses the account's setup and days, and keeps days only this device has", () => {
    const local: SavedData = { profile: profile(70), days: { a: day("a", 1), b: day("b", 2) } };
    const remote: SavedData = { profile: profile(68), days: { b: day("b", 20), c: day("c", 30) } };
    const m = mergeSaved(local, remote);
    expect(m.profile).toBe(remote.profile);
    expect(Object.keys(m.days).sort()).toEqual(["a", "b", "c"]);
    expect(m.days.b.food[0].kcal).toBe(20);
  });

  it("keeps this device's setup when the account has days but no setup", () => {
    const local: SavedData = { profile: profile(70), days: {} };
    expect(mergeSaved(local, { profile: null, days: { c: day("c", 1) } }).profile).toBe(local.profile);
  });

  it("explains sign-in errors in plain words", () => {
    expect(authMessage({ message: "Invalid login credentials" })).toMatch(/don't match/);
    expect(authMessage({ message: "User already registered" })).toMatch(/Sign in instead/);
  });
});
