export type Sex = "m" | "f";
/** "cut" = lose fat on a high-protein plan (same safe deficit as "lose"). */
export type Goal = "lose" | "cut" | "keep" | "gain";
export type Diet = "veg" | "egg" | "non" | "vegan" | "jain";
export type PlanStyle = "balanced" | "protein" | "lowcarb";
export type MealsPerDay = "3" | "4" | "5";
export type RecipeMix = "both" | "indian" | "world";

export interface Profile {
  sex: Sex;
  age: number;
  h: number; // height, cm
  w: number; // weight, kg
  act: string; // activity multiplier, e.g. "1.375"
  goal: Goal;
  days: string; // plan length: "7" | "14" | "30" | "60" | "90"
  diet: Diet;
  /** Older profiles only; replaced by mix. */
  cuisine?: string;
  /** Indian recipes, world recipes or both. Missing means both. */
  mix?: RecipeMix;
  /** Where they buy groceries, e.g. "DMart", "Blinkit". */
  shops?: string[];
  /** Fruits they like. */
  fruit?: string[];
  style: PlanStyle;
  prot: string[];
  grain: string[];
  veg: string[];
  avoid: string[];
  meals: MealsPerDay;
  cook: string;
  budget: string;
  health: string[]; // pregnancy, diabetes, heart, kidney
  start?: string; // YYYY-MM-DD
  /** Learned from weigh-ins (lib/adapt.ts): multiplies the formula's normal burn. */
  burnFactor?: number;
  /** When burnFactor was last updated, YYYY-MM-DD. */
  burnAt?: string;
}

export interface Plate {
  veg: number;
  grain: number;
  protein: number;
}

export interface Ingredient {
  item: string;
  qty: string;
}

export interface Meal {
  slot: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  plate: Plate;
  timeMin: number;
  ingredients: Ingredient[];
  steps: string[];
  /** Photo slug in public/food, or null for the illustrated fallback. */
  photo: string | null;
  /** Portion multiplier for built-in recipes (1.2 = 1.2× the listed quantities). */
  scale?: number;
}

export interface DayPlan {
  src: "ai" | "lib";
  tip: string;
  meals: Meal[];
}

export interface FoodEntry {
  name: string;
  kcal: number;
  protein: number;
  carbs?: number;
  fat?: number;
  src: "manual" | "plan" | "scan";
  /** Index of the plan meal this entry came from. */
  mi?: number;
  photo?: string | null;
}

export interface WorkoutEntry {
  name: string;
  min: number;
  kcal: number;
}

export interface DayLog {
  date: string;
  plan: DayPlan | null;
  food: FoodEntry[];
  moves: WorkoutEntry[];
  ate: number[];
  /** Morning weigh-in, kg. */
  weight?: number;
}
