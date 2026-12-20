/**
 * Brand picks shown under recipes, so people know what to buy.
 *
 * Rules, the same for every brand: nobody pays to be listed. Plain packs must
 * have one ingredient and no added sugar. Protein packs need 20 g+ protein per
 * 100 g and are listed by added sugar, lowest first. Figures are per 100 g as
 * published by the brand or a shop listing on the date below; labels change,
 * so the app always tells people to check the pack. `null` = we couldn't
 * confirm it, and the app says so rather than guessing.
 */
import type { Allergen } from "./foods";
import type { Profile } from "./types";

export const BRANDS_CHECKED = "December 2026";

export interface BrandPick {
  brand: string;
  product: string;
  /** Grams per 100 g. */
  protein: number;
  fibre: number | null;
  addedSugar: number | null;
  note: string;
  /** Not for these diets or allergies. */
  notVegan?: boolean;
  avoid?: Allergen[];
}

export interface BrandGuide {
  title: string;
  advice: string;
  plain: BrandPick[];
  protein: BrandPick[];
  proteinNote: string;
  limit: string;
}

const OATS: BrandGuide = {
  title: "Which oats to buy",
  advice: "Plain rolled oats are nearly the same in every brand: the pack should list one ingredient, oats. Choose by price and freshness.",
  // Sources: Open Food Facts and bigbasket (Yoga Bar), amazon.in and myfitness.in (MyFitness), Instamart (True Elements), bigbasket (Quaker).
  plain: [
    { brand: "Yoga Bar", product: "100% Rolled Oats", protein: 12.6, fibre: 10, addedSugar: 0, note: "Only oats" },
    { brand: "MyFitness", product: "Pro.Fitness Rolled Oats", protein: 13, fibre: 10, addedSugar: 0, note: "Only oats" },
    { brand: "True Elements", product: "Rolled Oats", protein: 13.1, fibre: 9.6, addedSugar: 0, note: "Only oats" },
    { brand: "Quaker", product: "Oats (plain)", protein: 11.8, fibre: 10, addedSugar: 0, note: "Only oats, easy to find" },
  ],
  // Sources: cleanplate.in (Yoga Bar), healthkart.com (MuscleBlaze), myfitness.in and Amazon (MyFitness).
  protein: [
    { brand: "Yoga Bar", product: "26% High Protein Oats, Dark Chocolate", protein: 26, fibre: 11.1, addedSugar: 0, note: "Sweetened with stevia and raisins", notVegan: true, avoid: ["dairy", "soy", "nuts"] },
    { brand: "MuscleBlaze", product: "High Protein Oats, Chocolate", protein: 26, fibre: 12.2, addedSugar: 5.2, note: "Sweetened with jaggery", notVegan: true, avoid: ["dairy", "soy", "nuts"] },
    { brand: "MyFitness", product: "Pro.Fitness High Protein Chocolate Oats", protein: 27, fibre: null, addedSugar: null, note: "Has jaggery: check the sugar on the pack", notVegan: true, avoid: ["dairy", "soy", "nuts"] },
  ],
  proteinNote: "These have whey and soy added, so they count as a protein food. They have more protein than the plain oats this recipe is worked out with.",
  limit: "Keep flavoured masala oats for once in a while. One popular pack has about 5 g of salt per 100 g, so a small 38 g packet is around 2 g: about 40% of the 5 g daily limit.",
};

/** Buying advice for a dish, fitted to the person; null when we have none for it. */
export function brandGuide(
  ingredients: { item: string }[],
  p?: Pick<Profile, "diet" | "avoid" | "health"> | null,
): BrandGuide | null {
  if (!ingredients.some((x) => /\boats\b/i.test(x.item))) return null;
  const avoid = p?.avoid ?? [];
  // Ordinary oats can carry gluten from wheat, so we don't suggest brands here.
  if (avoid.includes("gluten")) return null;
  // Extra protein with a kidney condition needs a doctor's advice.
  const noExtra = (p?.health ?? []).includes("kidney");
  return {
    ...OATS,
    protein: noExtra ? [] : OATS.protein.filter((b) =>
      !((p?.diet === "vegan" || p?.diet === "jain") && b.notVegan) && !b.avoid?.some((a) => avoid.includes(a))),
  };
}

/** "12.6 g protein · 10 g fibre · no added sugar", per 100 g. */
export function brandFacts(b: BrandPick): string {
  return [
    `${b.protein} g protein`,
    b.fibre === null ? null : `${b.fibre} g fibre`,
    b.addedSugar === null ? null : b.addedSugar === 0 ? "no added sugar" : `${b.addedSugar} g added sugar`,
  ].filter(Boolean).join(" \u00b7 ");
}