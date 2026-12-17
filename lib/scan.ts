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

export type ScanError = "not_connected" | "not_food" | "limit" | "failed";

/** Shown when a photo can't be checked; every case offers picking dishes by hand. */
export const SCAN_MESSAGES: Record<ScanError, string> = {
  not_connected: "Photo checking isn't set up on the laptop yet. Pick what's on your plate below instead.",
  not_food: "I couldn't see any food in this photo. Try again from above, or pick what's on your plate below.",
  limit: "Today's free photo checks are used up. Pick what's on your plate below; it works the same.",
  failed: "Something went wrong checking this photo. Pick what's on your plate below, or try again.",
};

/** An empty result to fill by hand from the dish list. */
export const EMPTY_RESULT: ScanResult = { items: [], confidence: "high", note: "" };
export type ScanOutcome = { result: ScanResult } | { error: ScanError };

/** Longest side of the photo sent for checking: enough detail, small upload. */
export const SCAN_MAX_PX = 1024;

/**
 * Send a JPEG (base64, no data: prefix) to the scan route and check the reply.
 * `base` is "" on the web and the laptop's address on the phone.
 */
export async function requestScan(base: string, data: string, mediaType = "image/jpeg"): Promise<ScanOutcome> {
  try {
    const res = await fetch(`${base}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaType, data }),
    });
    const body = await res.json().catch(() => null);
    if (res.ok && body?.result && Array.isArray(body.result.items)) return { result: body.result as ScanResult };
    const e = body?.error;
    return { error: e === "not_connected" || e === "not_food" || e === "limit" ? e : "failed" };
  } catch {
    return { error: "failed" };
  }
}

/** Web: shrink the photo in the browser, then check it. */
export async function analyzeFoodPhoto(photo: Blob): Promise<ScanOutcome> {
  try {
    const img = await createImageBitmap(photo);
    const k = Math.min(1, SCAN_MAX_PX / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
    return requestScan("", data);
  } catch {
    return { error: "failed" };
  }
}
