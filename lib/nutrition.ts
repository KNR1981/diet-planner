/**
 * All calorie maths lives here. Keep it pure (no React, no storage) so it can
 * be unit-tested and shared between client screens and server routes.
 */
import type { Goal, MealsPerDay, PlanStyle, Sex } from "./types";

export const KCAL_PER_KG_FAT = 7700;
/** Never plan a deficit bigger than this many kcal a day. */
export const MAX_DAILY_DEFICIT = 500;
/** ...or bigger than this share of maintenance, whichever is smaller. */
export const MAX_DEFICIT_SHARE = 0.2;
export const GAIN_SURPLUS = 300;
export const CALORIE_FLOOR: Record<Sex, number> = { f: 1200, m: 1500 };

export const LIMITS = {
  age: { min: 18, max: 90 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 30, max: 250 },
} as const;

export interface BodyInput {
  sex: Sex;
  age: number;
  h: number;
  w: number;
  act: string | number;
  goal: Goal;
  style: PlanStyle;
  /** Health notes; "kidney" keeps protein at the usual level. */
  health?: string[];
  /** Learned from weigh-ins (lib/adapt.ts); 1 or missing = the formula as is. */
  burnFactor?: number;
}

/** Goals that plan a calorie deficit. */
export const isLosing = (g: Goal) => g === "lose" || g === "cut";

/**
 * Protein per kg of body weight by goal. "cut" uses 2.0 g/kg, within the
 * 1.6–2.2 g/kg range shown to protect muscle while eating less.
 */
export const PROTEIN_PER_KG: Record<Goal, number> = { keep: 1.2, lose: 1.6, gain: 1.6, cut: 2.0 };

export interface Targets {
  bmr: number;
  tdee: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  floor: number;
  /** True when the safe minimum, not the deficit rule, set the target. */
  capped: boolean;
  /** Planned kcal under maintenance (0 for keep, negative for gain). */
  deficit: number;
}

const num = (x: unknown, d = 0) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : d;
};

/** Returns a list of problems; empty means the body details are usable. */
export function validateBody(p: { age: unknown; h: unknown; w: unknown }): string[] {
  const errs: string[] = [];
  const a = num(p.age, NaN), h = num(p.h, NaN), w = num(p.w, NaN);
  if (!(a >= LIMITS.age.min && a <= LIMITS.age.max))
    errs.push(`This plan is for adults aged ${LIMITS.age.min} to ${LIMITS.age.max}.`);
  if (!(h >= LIMITS.heightCm.min && h <= LIMITS.heightCm.max))
    errs.push(`Enter your height in cm (${LIMITS.heightCm.min}–${LIMITS.heightCm.max}).`);
  if (!(w >= LIMITS.weightKg.min && w <= LIMITS.weightKg.max))
    errs.push(`Enter your weight in kg (${LIMITS.weightKg.min}–${LIMITS.weightKg.max}).`);
  return errs;
}

/** Mifflin-St Jeor resting burn. */
export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "f" ? -161 : 5);
}

export function targets(p: BodyInput): Targets {
  const w = num(p.w, 70), h = num(p.h, 170), a = num(p.age, 25);
  const base = bmr(p.sex, w, h, a);
  const learned = Math.min(1.2, Math.max(0.8, num(p.burnFactor, 1) || 1));
  const tdee = base * num(p.act, 1.375) * learned;
  const floor = CALORIE_FLOOR[p.sex];

  let kcal = tdee;
  let capped = false;
  if (isLosing(p.goal)) {
    kcal = tdee - Math.min(MAX_DAILY_DEFICIT, tdee * MAX_DEFICIT_SHARE);
    if (kcal < floor) {
      // Hold at the safe minimum, but never ask someone to eat above maintenance to "lose".
      kcal = Math.min(floor, tdee);
      capped = true;
    }
  } else if (p.goal === "gain") {
    kcal = tdee + GAIN_SURPLUS;
  }

  // No extra protein with a kidney condition: that needs a doctor's advice.
  const kidney = (p.health ?? []).includes("kidney");
  const perKg = kidney ? Math.min(PROTEIN_PER_KG[p.goal], PROTEIN_PER_KG.lose) : PROTEIN_PER_KG[p.goal];
  const protein = Math.round(w * perKg * (p.style === "protein" && !kidney ? 1.1 : 1));
  const fatShare = p.style === "lowcarb" ? 0.35 : p.goal === "cut" ? 0.25 : 0.27;
  const fat = Math.round((kcal * fatShare) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));

  return {
    bmr: Math.round(base),
    tdee: Math.round(tdee),
    kcal: Math.round(kcal),
    protein,
    fat,
    carbs,
    floor,
    capped,
    deficit: Math.round(tdee) - Math.round(kcal),
  };
}

/** Share of the day's calories for each meal slot. */
export const MEAL_SPLIT: Record<MealsPerDay, [slot: string, share: number][]> = {
  "3": [["Breakfast", 0.3], ["Lunch", 0.4], ["Dinner", 0.3]],
  "4": [["Breakfast", 0.25], ["Lunch", 0.35], ["Evening snack", 0.1], ["Dinner", 0.3]],
  "5": [["Breakfast", 0.22], ["Mid-morning snack", 0.1], ["Lunch", 0.32], ["Evening snack", 0.1], ["Dinner", 0.26]],
};

export function mealSlots(meals: MealsPerDay, dayKcal: number) {
  return MEAL_SPLIT[meals].map(([slot, share]) => ({ slot, kcal: Math.round(dayKcal * share) }));
}

/** Rough kg of fat lost over `days` at a steady daily deficit. */
export function projectedLossKg(dailyDeficit: number, days: number): number {
  return (Math.max(0, dailyDeficit) * days) / KCAL_PER_KG_FAT;
}

/** Extra kcal burned by a workout, on top of resting burn: (MET − 1) × kg × hours. */
export function workoutBurn(met: number, weightKg: number, minutes: number): number {
  return Math.max(0, Math.round((met - 1) * weightKg * (minutes / 60)));
}

/** Today's balance: maintenance + workouts − eaten. Positive = deficit. */
export function dayBalance(tdee: number, burned: number, eaten: number) {
  const balance = tdee + burned - eaten;
  return {
    balance: Math.round(balance),
    isDeficit: balance >= 0,
    fatGrams: balance > 0 ? Math.round((balance / KCAL_PER_KG_FAT) * 1000) : 0,
  };
}

/** Day number within the plan, clamped to 1..length. Dates are YYYY-MM-DD. */
export function planDay(start: string | undefined, today: string, length: number): number {
  if (!start) return 1;
  const n = Math.floor((Date.parse(today) - Date.parse(start)) / 864e5) + 1;
  return Math.max(1, Math.min(length, Number.isFinite(n) ? n : 1));
}
