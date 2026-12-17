import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DISHES, dishItem, dishesFor, searchDishes } from "./dishes";
import { foodsIn, nutritionOf } from "./foods";

describe("dish list", () => {
  it("has unique ids and names", () => {
    expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length);
    expect(new Set(DISHES.map((d) => d.n)).size).toBe(DISHES.length);
  });

  it("gives realistic calories for one household portion", () => {
    for (const d of DISHES) {
      const k = nutritionOf(d.g).k;
      expect(k, d.n).toBeGreaterThanOrEqual(15);
      expect(k, d.n).toBeLessThanOrEqual(650);
    }
    // Spot checks against the Indian food tables.
    expect(dishItem(DISHES.find((d) => d.id === "phulka")!).kcalLow).toBeGreaterThan(85);
    expect(dishItem(DISHES.find((d) => d.id === "phulka")!).kcalLow).toBeLessThan(110);
    expect(dishItem(DISHES.find((d) => d.id === "idli")!).kcalLow).toBeLessThan(90);
  });

  it("only shows dishes that suit the diet", () => {
    const kinds = (diet: Parameters<typeof dishesFor>[0]) => dishesFor(diet).flatMap((d) => foodsIn(d.g));
    expect(kinds("veg").some((x) => x.diet === "meat" || x.diet === "egg")).toBe(false);
    expect(kinds("egg").some((x) => x.diet === "meat")).toBe(false);
    expect(kinds("vegan").every((x) => x.diet === "plant")).toBe(true);
    expect(kinds("jain").some((x) => x.root || x.diet === "meat" || x.diet === "egg")).toBe(false);
    expect(dishesFor("non")).toHaveLength(DISHES.length);
  });

  it("scales portions and finds dishes by other names", () => {
    const roti = DISHES.find((d) => d.id === "phulka")!;
    expect(dishItem(roti, 3).kcalLow).toBe(Math.round(nutritionOf(roti.g).k * 3));
    expect(dishItem(roti, 3).portion).toBe("3 × 1 roti");
    expect(searchDishes(DISHES, "chapati").map((d) => d.id)).toContain("phulka");
    expect(searchDishes(DISHES, "chai").map((d) => d.id)).toEqual(["tea"]);
  });

  it("only uses photos that exist", () => {
    for (const d of DISHES) if (d.photo) expect(existsSync(`public/food/${d.photo}.webp`), d.photo).toBe(true);
  });
});
