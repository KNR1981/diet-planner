/**
 * Food photo scanning: result shape, totals and logging. The AI call is not
 * connected yet: `analyzeFoodPhoto` is the one place to wire up a server
 * route (e.g. POST /api/scan) that returns a ScanResult.
 */
import type { FoodEntry } from "./types";

export interface ScanItem {
  name: string;
  portion: string;
  kcalLow: number;
  kcalHigh: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface ScanResult {
  items: ScanItem[];
  confidence: "low" | "medium" | "high";
  note: string;
}

/** How much of the scanned plate the person ate. */
export const PORTIONS = [
  { v: 0.5, l: "Half" },
  { v: 1, l: "All of it" },
  { v: 1.5, l: "1.5×" },
  { v: 2, l: "Double" },
] as const;

export interface ScanTotals {
  kcalLow: number;
  kcalHigh: number;
  kcalMid: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function scanTotals(r: ScanResult, mult = 1): ScanTotals {
  const s = (k: keyof Omit<ScanItem, "name" | "portion">) => r.items.reduce((a, x) => a + (Number(x[k]) || 0), 0) * mult;
  const lo = s("kcalLow"), hi = Math.max(s("kcalHigh"), lo);
  return {
    kcalLow: Math.round(lo),
    kcalHigh: Math.round(hi),
    kcalMid: Math.round((lo + hi) / 2),
    protein: Math.round(s("protein")),
    carbs: Math.round(s("carbs")),
    fat: Math.round(s("fat")),
  };
}

/** The food-log entry for a scan, using the middle of the calorie range. */
export function scanToEntry(r: ScanResult, mult: number, photo: string | null): FoodEntry {
  const t = scanTotals(r, mult);
  const name = r.items.map((x) => x.name).join(", ") + (mult !== 1 ? ` (×${mult})` : "");
  return { name: name || "Scanned food", kcal: t.kcalMid, protein: t.protein, carbs: t.carbs, fat: t.fat, src: "scan", photo };
}

/** A sample result, shown only when the person asks to preview the result card. */
export const EXAMPLE_RESULT: ScanResult = {
  items: [
    { name: "Idli", portion: "3 pieces", kcalLow: 160, kcalHigh: 200, protein: 6, carbs: 36, fat: 1 },
    { name: "Sambar", portion: "1 bowl", kcalLow: 110, kcalHigh: 150, protein: 6, carbs: 18, fat: 3 },
    { name: "Coconut chutney", portion: "2 tbsp", kcalLow: 60, kcalHigh: 90, protein: 1, carbs: 3, fat: 7 },
  ],
  confidence: "medium",
  note: "Chutney and any ghee on top can change this a lot.",
};

export type ScanOutcome = { result: ScanResult } | { error: "not_connected" | "failed" };

/** Not connected yet. Later: shrink the photo, POST it to a server route, validate the reply. */
export async function analyzeFoodPhoto(_photo: Blob): Promise<ScanOutcome> {
  void _photo;
  return { error: "not_connected" };
}
