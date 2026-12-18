/**
 * Learning each person's real calorie burn from their weigh-ins and food logs.
 *
 * The formula in nutrition.ts (Mifflin-St Jeor × activity) is a population
 * average and is often 10–20% off for one person. Energy balance lets us check
 * it: over a few weeks,
 *
 *   real daily burn ≈ average eaten − (weight change per day × 7,700 kcal/kg)
 *
 * We fit a straight line through the weigh-ins (so one salty day or a water
 * swing doesn't decide anything), use only days with food really logged, and
 * move the formula only part of the way when the data is thin. The result is a
 * multiplier on the formula's burn, kept within ±20%, so it stays sensible as
 * weight changes. Safety rules in targets() still apply on top.
 */
import { KCAL_PER_KG_FAT, targets, type BodyInput } from "./nutrition";
import type { DayLog } from "./types";

/** How far back we look. */
export const WINDOW_DAYS = 28;
/** Fewest days between the first and last weigh-in. */
export const MIN_SPAN_DAYS = 14;
export const MIN_WEIGH_INS = 4;
/** Fewest days with food fully logged inside the weigh-in span. */
export const MIN_LOGGED_DAYS = 8;
/** A day counts as logged when at least this share of the target was entered. */
export const LOGGED_SHARE = 0.5;
/** Full trust in the data at this many logged days; less means a partial step. */
export const FULL_TRUST_DAYS = 21;
export const FACTOR_RANGE = { min: 0.8, max: 1.2 } as const;
/** Ignore changes smaller than this (kcal a day): not worth moving targets. */
export const MIN_CHANGE_KCAL = 50;

const DAY = 864e5;
const dayNum = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / DAY);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const sumKcal = (a: { kcal: number }[]) => a.reduce((s, x) => s + (Number(x.kcal) || 0), 0);

export type Learning =
  | {
      status: "need-data";
      weighIns: number;
      spanDays: number;
      loggedDays: number;
      /** The first thing still missing, in plain words. */
      next: string;
    }
  | {
      status: "ready";
      /** Fitted weight on the last weigh-in day. */
      trendKg: number;
      /** kg per week; negative = losing. */
      ratePerWeek: number;
      avgEaten: number;
      avgWorkouts: number;
      loggedDays: number;
      spanDays: number;
      /** The formula's normal burn at the profile's weight (no learning). */
      formulaBurn: number;
      /** What the data says the normal burn is (outside the safe range is clamped in factor). */
      observedBurn: number;
      /** Multiplier to store on the profile. */
      factor: number;
      /** Normal burn with that factor. */
      learnedBurn: number;
      /** Normal burn with the factor in use now. */
      currentBurn: number;
      /** True when the new factor moves the burn enough to be worth updating. */
      worthUpdating: boolean;
      /** The data looked far from the formula, often a sign of meals not logged. */
      unusual: boolean;
      /** Losing more than 1% of body weight a week. */
      tooFast: boolean;
    };

/** Least-squares line through (x, y); returns the slope and the value at xEnd. */
function fitLine(pts: { x: number; y: number }[], xEnd: number) {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxy = 0, sxx = 0;
  for (const p of pts) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
  }
  const slope = sxx ? sxy / sxx : 0;
  return { slope, end: my + slope * (xEnd - mx) };
}

export function learnBurn(p: BodyInput & { burnFactor?: number }, days: Record<string, DayLog>, today: string): Learning {
  const t0 = dayNum(today) - (WINDOW_DAYS - 1);
  const inWindow = Object.values(days).filter((d) => dayNum(d.date) >= t0 && dayNum(d.date) <= dayNum(today));
  const weighed = inWindow
    .filter((d) => typeof d.weight === "number" && d.weight > 0)
    .map((d) => ({ x: dayNum(d.date), y: d.weight as number }))
    .sort((a, b) => a.x - b.x);

  const plain = targets({ ...p, burnFactor: undefined });
  const now = targets(p);
  const first = weighed[0]?.x ?? 0;
  const last = weighed.at(-1)?.x ?? 0;
  const spanDays = weighed.length ? last - first : 0;
  // Days inside the weigh-in span with the food fully logged.
  const span = inWindow.filter((d) => dayNum(d.date) >= first && dayNum(d.date) <= last);
  const logged = span.filter((d) => sumKcal(d.food) >= plain.kcal * LOGGED_SHARE);

  if (weighed.length < MIN_WEIGH_INS || spanDays < MIN_SPAN_DAYS || logged.length < MIN_LOGGED_DAYS) {
    const next =
      weighed.length < MIN_WEIGH_INS
        ? `Weigh in ${MIN_WEIGH_INS - weighed.length} more time${MIN_WEIGH_INS - weighed.length === 1 ? "" : "s"} (best: mornings, before breakfast).`
        : spanDays < MIN_SPAN_DAYS
          ? `Keep weighing in for ${MIN_SPAN_DAYS - spanDays} more day${MIN_SPAN_DAYS - spanDays === 1 ? "" : "s"}.`
          : `Log everything you eat on ${MIN_LOGGED_DAYS - logged.length} more day${MIN_LOGGED_DAYS - logged.length === 1 ? "" : "s"}.`;
    return { status: "need-data", weighIns: weighed.length, spanDays, loggedDays: logged.length, next };
  }

  const { slope, end } = fitLine(weighed, last); // kg per day
  const avgEaten = sumKcal(logged.flatMap((d) => d.food)) / logged.length;
  // Workouts: averaged over every day in the span (a day without one counts as 0).
  const avgWorkouts = sumKcal(span.flatMap((d) => d.moves)) / (spanDays + 1);
  const observedBurn = avgEaten - slope * KCAL_PER_KG_FAT - avgWorkouts;

  const raw = observedBurn / plain.tdee;
  const trust = Math.min(1, logged.length / FULL_TRUST_DAYS);
  const factor = Math.round(clamp(1 + (raw - 1) * trust, FACTOR_RANGE.min, FACTOR_RANGE.max) * 1000) / 1000;
  const learnedBurn = Math.round(plain.tdee * factor);

  return {
    status: "ready",
    trendKg: Math.round(end * 10) / 10,
    ratePerWeek: Math.round(slope * 7 * 100) / 100,
    avgEaten: Math.round(avgEaten),
    avgWorkouts: Math.round(avgWorkouts),
    loggedDays: logged.length,
    spanDays,
    formulaBurn: plain.tdee,
    observedBurn: Math.round(observedBurn),
    factor,
    learnedBurn,
    currentBurn: now.tdee,
    worthUpdating: Math.abs(learnedBurn - now.tdee) >= MIN_CHANGE_KCAL,
    unusual: raw < 0.7 || raw > 1.3,
    tooFast: slope * 7 < -0.01 * end,
  };
}
