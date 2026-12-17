import { describe, expect, it } from "vitest";
import { combineQty, scaleQty } from "./quantity";

describe("combineQty", () => {
  it("adds up amounts in the same unit", () => {
    expect(combineQty(["150 g", "225 g"])).toBe("375 g");
    expect(combineQty(["30 g dry", "45 g dry"])).toBe("75 g dry");
  });
  it("lists amounts it can't add", () => {
    expect(combineQty(["1 tsp", "2 tsp"])).toBe("1 tsp + 2 tsp");
    expect(combineQty(["80 g", "1 cup"])).toBe("80 g + 1 cup");
    expect(combineQty(["", "to taste"])).toBe("to taste");
  });
});

describe("scaleQty", () => {
  it("rounds grams to the nearest 5", () => {
    expect(scaleQty("80 g", 1.2)).toBe("95 g");
    expect(scaleQty("70 g dry", 0.8)).toBe("55 g dry");
    expect(scaleQty("10 g", 1.3)).toBe("13 g");
  });

  it("uses quarter fractions for cups and spoons, and fixes the plural", () => {
    expect(scaleQty("1 cup", 1.5)).toBe("1½ cups");
    expect(scaleQty("1.5 cups", 0.6)).toBe("1 cup");
    expect(scaleQty("1 tsp", 0.5)).toBe("½ tsp");
    expect(scaleQty("1 tsp each", 2)).toBe("2 tsp each");
  });

  it("rounds counts to whole pieces, never below one", () => {
    expect(scaleQty("3", 1.4)).toBe("4");
    expect(scaleQty("2 slices", 1.5)).toBe("3 slices");
    expect(scaleQty("1 medium", 0.4)).toBe("1 medium");
  });

  it("scales counts in brackets too", () => {
    expect(scaleQty("60 g (2 phulkas)", 1.5)).toBe("90 g (3 phulkas)");
  });

  it("leaves text without a number, and ×1, alone", () => {
    expect(scaleQty("to taste", 2)).toBe("to taste");
    expect(scaleQty("a handful", 2)).toBe("a handful");
    expect(scaleQty("80 g", 1)).toBe("80 g");
  });
});
