import { describe, expect, it } from "vitest";
import { matchPhoto, PHOTOS } from "./photos";
import { LIB } from "./recipes";

describe("matchPhoto", () => {
  it("picks the dish named first", () => {
    expect(matchPhoto("Rajma with brown rice and kachumber")).toBe("rajma-rice");
    expect(matchPhoto("Paneer tikka millet bowl")).toBe("paneer-tikka");
    expect(matchPhoto("Greek yogurt with banana and seeds")).toBe("greek-yogurt");
    expect(matchPhoto("Vegetable oats upma")).toBe("upma");
    expect(matchPhoto("Curd rice with pomegranate")).toBe("curd-rice");
  });

  it("handles plurals and case", () => {
    expect(matchPhoto("3 IDLIS with coconut chutney")).toBe("idli");
    expect(matchPhoto("Two phulkas")).toBe("phulka");
  });

  it("never shows a meat photo for a vegetarian dish or user", () => {
    expect(matchPhoto("Veg biryani with raita")).not.toBe("biryani");
    expect(matchPhoto("Chicken biryani", "veg")).not.toBe("biryani");
    expect(matchPhoto("Chicken biryani", "non")).toBe("biryani");
    expect(matchPhoto("Masala omelette", "vegan")).toBeNull();
  });

  it("falls back to an ingredient when no dish name matches", () => {
    expect(matchPhoto("Lemon pepper chicken with salad", "non")).toBe("salad");
    expect(matchPhoto("Pepper chicken", "non")).toBe("chicken-curry");
    expect(matchPhoto("Steamed fish in banana leaf", "non")).toBe("grilled-fish");
    expect(matchPhoto("Masoor dal with jeera rice")).toBe("dal-tadka");
    expect(matchPhoto("Roasted chana and an apple")).toBe("chole");
  });

  it("returns null when nothing fits", () => {
    expect(matchPhoto("Quinoa pulao")).toBeNull();
  });

  it("every built-in recipe has a real photo", () => {
    const slugs = new Set(PHOTOS.map((p) => p.slug));
    for (const r of LIB) expect(slugs.has(r.photo ?? ""), r.n).toBe(true);
  });
});
