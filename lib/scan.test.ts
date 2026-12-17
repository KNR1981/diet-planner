import { describe, expect, it } from "vitest";
import { EXAMPLE_RESULT, scanToEntry, scanTotals, type ScanResult } from "./scan";

describe("scanTotals", () => {
  it("adds up items and scales by portion", () => {
    expect(scanTotals(EXAMPLE_RESULT)).toEqual({ kcalLow: 330, kcalHigh: 440, kcalMid: 385, protein: 13, carbs: 57, fat: 11 });
    expect(scanTotals(EXAMPLE_RESULT, 0.5).kcalMid).toBe(193);
    expect(scanTotals(EXAMPLE_RESULT, 2).kcalHigh).toBe(880);
  });

  it("copes with missing or swapped numbers", () => {
    const r: ScanResult = { items: [{ name: "Dal", portion: "", kcalLow: 200, kcalHigh: 150, protein: NaN, carbs: 20, fat: 5 }], confidence: "low", note: "" };
    const t = scanTotals(r);
    expect(t.kcalHigh).toBeGreaterThanOrEqual(t.kcalLow);
    expect(t.protein).toBe(0);
  });
});

describe("scanToEntry", () => {
  it("logs the middle of the range with a readable name", () => {
    const e = scanToEntry(EXAMPLE_RESULT, 1.5, "idli");
    expect(e).toMatchObject({ name: "Idli, Sambar, Coconut chutney (×1.5)", kcal: 578, src: "scan", photo: "idli" });
  });
});
