/**
 * Nutrition per 100 g of each ingredient, as bought (dals, grains and meat
 * raw; vegetables raw and trimmed). Recipe calories and macros are worked out
 * from these, so they always match the ingredient list.
 *
 * Sources, rounded: Indian Food Composition Tables 2017 (ICMR-NIN) for Indian
 * foods; USDA FoodData Central for the rest. Carbs are available carbohydrate
 * (fibre counted separately), as in IFCT.
 */

export type FoodDiet = "plant" | "dairy" | "egg" | "meat";
/** Matches the "Foods to avoid" chip values. */
export type Allergen = "nuts" | "dairy" | "gluten" | "soy" | "shellfish" | "onion and garlic";
/** Which "foods you like" chip this ingredient counts for. */
export type Pick = { kind: "prot" | "grain" | "veg" | "fruit"; v: string };

export interface Food {
  /** grams per 100 g */
  p: number; c: number; f: number; fib: number;
  diet: FoodDiet;
  avoid?: Allergen[];
  pick?: Pick;
  /** Root or bulb vegetables, which Jain food leaves out. */
  root?: boolean;
}

const plant = (p: number, c: number, f: number, fib: number, extra: Partial<Food> = {}): Food => ({ p, c, f, fib, diet: "plant", ...extra });
const prot = (v: string): { pick: Pick } => ({ pick: { kind: "prot", v } });
const grain = (v: string): { pick: Pick } => ({ pick: { kind: "grain", v } });
const veg = (v: string): { pick: Pick } => ({ pick: { kind: "veg", v } });
const fruit = (v: string): { pick: Pick } => ({ pick: { kind: "fruit", v } });

export const FOODS = {
  // Dals, beans and soy (dry)
  moongDal: plant(24.0, 46.1, 1.3, 9.4, prot("dal")),
  wholeMoong: plant(22.5, 40.9, 1.1, 17.0, prot("dal")),
  /** Home-sprouted moong with short tails: about 40 g dry moong per 100 g. */
  moongSprouts: plant(9.0, 16.4, 0.45, 6.8, prot("dal")),
  toorDal: plant(21.7, 55.2, 1.6, 9.1, prot("dal")),
  masoorDal: plant(24.4, 49.4, 0.8, 10.4, prot("dal")),
  uradDal: plant(23.0, 48.0, 1.6, 12.0, prot("dal")),
  chickpeas: plant(19.0, 49.0, 5.5, 15.0, prot("chana")),
  kalaChana: plant(18.5, 42.0, 5.2, 25.0, prot("chana")),
  roastedChana: plant(22.0, 45.0, 5.5, 16.0, prot("chana")),
  besan: plant(22.4, 47.0, 6.7, 10.8, prot("chana")),
  rajma: plant(21.0, 46.0, 1.3, 16.0, prot("rajma")),
  soyaChunks: plant(52.0, 20.0, 0.5, 13.0, { ...prot("soya"), avoid: ["soy"] }),
  tofu: plant(15.5, 2.0, 8.5, 1.0, { ...prot("tofu"), avoid: ["soy"] }),
  soyMilk: plant(2.9, 1.2, 1.6, 0.5, { avoid: ["soy"] }),

  // Dairy
  curd: { p: 3.1, c: 3.0, f: 4.0, fib: 0, diet: "dairy", avoid: ["dairy"], ...prot("curd") },
  /** Low-fat Greek yogurt or hung curd. */
  greekYogurt: { p: 10.0, c: 4.0, f: 1.5, fib: 0, diet: "dairy", avoid: ["dairy"], ...prot("curd") },
  paneer: { p: 18.3, c: 1.2, f: 20.8, fib: 0, diet: "dairy", avoid: ["dairy"], ...prot("paneer") },
  milk: { p: 3.1, c: 4.7, f: 3.0, fib: 0, diet: "dairy", avoid: ["dairy"] }, // toned milk
  feta: { p: 14.0, c: 4.0, f: 21.0, fib: 0, diet: "dairy", avoid: ["dairy"] },
  cheese: { p: 22.0, c: 2.0, f: 22.0, fib: 0, diet: "dairy", avoid: ["dairy"] },
  ghee: { p: 0, c: 0, f: 99.5, fib: 0, diet: "dairy", avoid: ["dairy"] },

  // Eggs, meat, fish (raw, edible part)
  egg: { p: 12.6, c: 0.7, f: 9.5, fib: 0, diet: "egg", ...prot("eggs") }, // one egg ≈ 50 g
  eggWhite: { p: 10.9, c: 0.7, f: 0.2, fib: 0, diet: "egg", ...prot("eggs") }, // one white ≈ 33 g
  chickenBreast: { p: 22.5, c: 0, f: 2.6, fib: 0, diet: "meat", ...prot("chicken") },
  chicken: { p: 19.5, c: 0, f: 5.0, fib: 0, diet: "meat", ...prot("chicken") }, // skinless curry cut
  fish: { p: 18.0, c: 0, f: 2.0, fib: 0, diet: "meat", ...prot("fish") }, // rohu, basa, seer
  mutton: { p: 20.0, c: 0, f: 5.0, fib: 0, diet: "meat", ...prot("mutton") }, // lean, fat trimmed

  // Grains (dry)
  atta: plant(11.0, 64.0, 1.7, 11.0, { ...grain("roti"), avoid: ["gluten"] }),
  rice: plant(7.9, 78.2, 0.5, 2.8, grain("white rice")),
  riceFlour: plant(6.0, 79.0, 1.4, 2.4),
  brownRice: plant(7.5, 72.5, 2.7, 3.6, grain("brown rice")),
  ragi: plant(7.2, 66.8, 1.9, 11.2, grain("ragi")),
  jowar: plant(10.0, 67.7, 1.7, 10.2, grain("jowar")),
  foxtailMillet: plant(12.3, 60.1, 4.3, 6.7, grain("millets")),
  littleMillet: plant(10.1, 65.6, 3.9, 7.7, grain("millets")),
  /** Oats are often grown and milled beside wheat, so counted as gluten. */
  oats: plant(13.2, 58.0, 6.5, 10.0, { ...grain("oats"), avoid: ["gluten"] }),
  poha: plant(6.6, 77.0, 1.2, 2.5, grain("poha")),
  quinoa: plant(14.1, 57.2, 6.1, 7.0, grain("quinoa")),
  pasta: plant(13.9, 66.0, 2.9, 9.0, { ...grain("pasta"), avoid: ["gluten"] }), // wholewheat
  bread: plant(12.5, 41.0, 3.5, 7.0, { ...grain("bread"), avoid: ["gluten"] }), // wholewheat, one slice ≈ 30 g
  tortilla: plant(9.5, 40.0, 7.5, 7.0, { ...grain("roti"), avoid: ["gluten"] }), // wholewheat
  pita: plant(9.8, 47.0, 2.6, 7.4, { ...grain("bread"), avoid: ["gluten"] }),
  makhana: plant(9.7, 74.0, 0.1, 3.0),
  rava: plant(12.7, 68.9, 1.1, 3.9, { avoid: ["gluten"] }), // semolina (suji)
  maida: plant(10.3, 73.6, 1.0, 2.7, { avoid: ["gluten"] }),
  sugar: plant(0, 99.8, 0, 0),

  // Fats, nuts and seeds
  oil: plant(0, 0, 100, 0), // one tsp ≈ 5 g
  peanuts: plant(25.8, 7.6, 49.2, 8.5, { avoid: ["nuts"] }),
  almonds: plant(21.2, 9.1, 49.9, 12.5, { avoid: ["nuts"] }),
  peanutButter: plant(22.5, 17.5, 51.0, 4.8, { avoid: ["nuts"] }),
  walnuts: plant(15.2, 7.0, 65.2, 6.7, { avoid: ["nuts"] }),
  flaxSeeds: plant(18.3, 1.6, 42.2, 27.3),
  chiaSeeds: plant(16.5, 7.7, 30.7, 34.4),
  sesame: plant(17.7, 11.7, 49.7, 11.8),
  coconut: plant(3.3, 6.2, 33.5, 9.0), // fresh, grated
  coconutMilkLight: plant(0.8, 2.5, 7.0, 0),

  // Sauces and sweeteners
  hummus: plant(7.9, 8.3, 9.6, 6.0),
  /** Thai curry pastes often contain shrimp, so counted as shellfish. */
  curryPaste: plant(2.0, 10.0, 5.0, 3.0, { avoid: ["shellfish"] }),
  soySauce: plant(8.0, 5.0, 0.1, 0.8, { avoid: ["soy", "gluten"] }),
  jaggery: plant(0.4, 95.0, 0.1, 0),
  honey: { p: 0.3, c: 82.0, f: 0, fib: 0.2, diet: "plant" },
  olives: plant(0.8, 3.0, 11.0, 3.0),
  corn: plant(3.3, 16.7, 1.4, 2.0),

  // Vegetables (raw)
  spinach: plant(2.9, 1.4, 0.4, 2.2, veg("spinach")),
  methi: plant(4.4, 4.0, 0.9, 1.1),
  herbs: plant(3.3, 4.0, 0.6, 6.0), // mint, coriander, basil
  onion: plant(1.1, 7.6, 0.1, 1.7, { avoid: ["onion and garlic"], root: true }),
  garlic: plant(6.4, 33.0, 0.5, 2.1, { avoid: ["onion and garlic"], root: true }),
  ginger: plant(1.8, 15.8, 0.8, 2.0, { root: true }),
  tomato: plant(0.9, 2.7, 0.2, 1.2, veg("tomato")),
  cucumber: plant(0.7, 2.9, 0.1, 0.5, veg("cucumber")),
  carrot: plant(0.9, 6.8, 0.2, 2.8, { ...veg("carrot"), root: true }),
  cabbage: plant(1.3, 3.3, 0.1, 2.5, veg("cabbage")),
  lettuce: plant(1.4, 1.5, 0.2, 1.3),
  broccoli: plant(2.8, 4.0, 0.4, 2.6, veg("broccoli")),
  capsicum: plant(0.9, 4.6, 0.2, 1.7, veg("capsicum")),
  beans: plant(1.8, 4.3, 0.2, 2.7, veg("beans")),
  mushroom: plant(3.1, 2.3, 0.3, 1.0, veg("mushroom")),
  peas: plant(5.4, 9.8, 0.4, 5.7, veg("peas")),
  drumstick: plant(2.1, 3.7, 0.2, 4.8),
  cauliflower: plant(1.9, 3.0, 0.3, 2.0, veg("cauliflower")),
  bottleGourd: plant(0.6, 2.9, 0.1, 0.5, veg("bottle gourd")),
  pumpkin: plant(1.0, 5.5, 0.1, 0.5),
  brinjal: plant(1.0, 3.0, 0.2, 3.0),
  zucchini: plant(1.2, 2.1, 0.3, 1.0, veg("zucchini")),
  sweetPotato: plant(1.6, 17.1, 0.1, 3.0, { ...veg("sweet potato"), root: true }),
  potato: plant(1.9, 15.4, 0.1, 2.1, { root: true }),
  okra: plant(1.9, 4.3, 0.2, 3.2, veg("okra")),

  // Fruit
  banana: plant(1.1, 20.0, 0.3, 2.6, fruit("banana")),
  apple: plant(0.3, 11.4, 0.2, 2.4, fruit("apple")),
  berries: plant(0.7, 5.7, 0.3, 2.0, fruit("berries")),
  pomegranate: plant(1.7, 14.7, 1.2, 4.0, fruit("pomegranate")),
} satisfies Record<string, Food>;

export type FoodKey = keyof typeof FOODS;
/** A recipe's ingredients by weight, in grams. */
export type Grams = Partial<Record<FoodKey, number>>;

export interface Nutrition { k: number; p: number; c: number; f: number; fib: number }

/**
 * Totals for a list of ingredient weights. Energy uses the IFCT 2017 factors:
 * 4 kcal per g of protein and carbohydrate, 9 per g of fat, 2 per g of fibre.
 */
export function nutritionOf(g: Grams): Nutrition {
  let p = 0, c = 0, f = 0, fib = 0;
  for (const [key, grams] of Object.entries(g) as [FoodKey, number][]) {
    const x = FOODS[key] as Food, m = grams / 100;
    p += x.p * m; c += x.c * m; f += x.f * m; fib += x.fib * m;
  }
  return { k: Math.round(p * 4 + c * 4 + f * 9 + fib * 2), p: Math.round(p), c: Math.round(c), f: Math.round(f), fib: Math.round(fib) };
}

export const foodsIn = (g: Grams): Food[] => (Object.keys(g) as FoodKey[]).map((k) => FOODS[k] as Food);
