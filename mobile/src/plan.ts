/**
 * Day plans on the phone come from the built-in recipe library (the same one the
 * website falls back to), so the demo works without the AI server.
 */
import { planDay, targets } from "@shared/nutrition";
import { libraryPlan, librarySwap, recipeById, recipeId, type Recipe } from "@shared/recipes";
import type { DayPlan, Meal, Profile } from "@shared/types";
import { todayKey, updateDay } from "./store";

export function dayNumber(p: Profile, date = todayKey()) {
  return planDay(p.start, date, Number(p.days) || 30);
}

export function makeTodayPlan(p: Profile, date = todayKey()) {
  const plan: DayPlan = libraryPlan(p, targets(p), dayNumber(p, date));
  updateDay(date, (d) => ({ ...d, plan, ate: [], food: d.food.filter((f) => f.src !== "plan") }));
}

export function swapTodayMeal(p: Profile, i: number, date = todayKey()) {
  updateDay(date, (d) => {
    if (!d.plan?.meals[i]) return d;
    const meal = librarySwap(p, d.plan.meals[i], d.plan.meals);
    d.plan.meals[i] = meal;
    // A swapped meal is not eaten yet.
    if (d.ate.includes(i)) {
      d.ate = d.ate.filter((x) => x !== i);
      d.food = d.food.filter((f) => f.mi !== i);
    }
    return d;
  });
}

export function toggleEaten(i: number, date = todayKey()) {
  updateDay(date, (d) => {
    const m = d.plan?.meals[i];
    if (!m) return d;
    if (d.ate.includes(i)) {
      d.ate = d.ate.filter((x) => x !== i);
      d.food = d.food.filter((f) => f.mi !== i);
    } else {
      d.ate.push(i);
      d.food.push({ name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, src: "plan", mi: i, photo: m.photo });
    }
    return d;
  });
}

/** The built-in recipe a planned meal came from, if any. */
export function recipeFor(m: Meal) {
  return recipeById(recipeId({ n: m.name }));
}

export const sum = <T,>(a: T[], k: keyof T) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);

/** Green food-label mark: recipes that suit vegetarians. */
export const isVeg = (r: Recipe) => r.ok.includes("veg") || r.ok.includes("vegan") || r.ok.includes("jain");
