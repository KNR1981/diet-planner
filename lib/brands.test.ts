import { describe, expect, it } from "vitest";
import { brandFacts, brandGuide } from "./brands";
import { LIB } from "./recipes";

const oats = [{ item: "Rolled oats" }];
const person = { diet: "veg", avoid: [], health: [] } as Parameters<typeof brandGuide>[1];

describe("brand picks", () => {
  it("shows for dishes with oats only", () => {
    expect(brandGuide(oats, person)).not.toBeNull();
    expect(brandGuide([{ item: "Poha" }], person)).toBeNull();
    for (const r of LIB) expect(Boolean(brandGuide(r.i.map(([item]) => ({ item })))), r.n).toBe("oats" in r.g);
  });

  it("holds every brand to the same rules", () => {
    const g = brandGuide(oats, person)!;
    for (const b of g.plain) expect(b.addedSugar, b.brand).toBe(0);
    for (const b of g.protein) expect(b.protein, b.brand).toBeGreaterThanOrEqual(20);
    const sugars = g.protein.map((b) => b.addedSugar ?? Infinity);
    expect(sugars).toEqual([...sugars].sort((a, b) => a - b));
  });

  it("never suggests whey packs to vegans, dairy avoiders or people with a kidney condition", () => {
    expect(brandGuide(oats, { ...person!, diet: "vegan" })!.protein).toEqual([]);
    expect(brandGuide(oats, { ...person!, avoid: ["dairy"] })!.protein).toEqual([]);
    expect(brandGuide(oats, { ...person!, health: ["kidney"] })!.protein).toEqual([]);
    expect(brandGuide(oats, { ...person!, avoid: ["gluten"] })).toBeNull();
  });

  it("leaves out figures we could not confirm", () => {
    const b = brandGuide(oats, person)!.protein.find((x) => x.brand === "MyFitness")!;
    expect(brandFacts(b)).toBe("27 g protein");
  });
});