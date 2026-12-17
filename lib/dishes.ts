/**
 * Everyday dishes in household portions, for picking what's on a plate by
 * hand or fixing a photo guess. Each portion is weighed raw (as cooked at
 * home: dal and rice dry, vegetables trimmed), so its numbers come from the
 * same Indian food tables as the recipes (lib/foods.ts).
 */
import { foodsIn, nutritionOf, type Grams } from "./foods";
import type { ScanItem } from "./scan";
import type { Diet } from "./types";

export interface Dish {
  id: string;
  /** Dish name, as said at home. */
  n: string;
  /** One portion, in household words with its cooked size. */
  unit: string;
  g: Grams;
  /** A photo in public/food, when one fits. */
  photo?: string;
  /** Other names people search for. */
  aka?: string;
}

const D = (id: string, n: string, unit: string, g: Grams, extra: Partial<Dish> = {}): Dish => ({ id, n, unit, g, ...extra });

export const DISHES: Dish[] = [
  // Breads and rice
  D("phulka", "Phulka / roti", "1 roti", { atta: 30 }, { aka: "chapati chapathi" }),
  D("chapati-ghee", "Chapati with ghee", "1 chapati", { atta: 30, ghee: 3 }),
  D("paratha", "Plain paratha", "1 paratha", { atta: 50, oil: 7 }, { photo: "paratha" }),
  D("bhakri", "Jowar bhakri / roti", "1 bhakri", { jowar: 40 }, { aka: "jolada rotti" }),
  D("ragi-mudde", "Ragi mudde / ball", "1 ball", { ragi: 60 }, { aka: "ragi sankati" }),
  D("rice", "Rice, cooked", "1 katori (150 g)", { rice: 50 }, { aka: "chawal annam sadam" }),
  D("brown-rice", "Brown rice, cooked", "1 katori (150 g)", { brownRice: 50 }),
  D("bread", "Bread slice", "1 slice", { bread: 30 }),

  // Breakfast
  D("idli", "Idli", "1 idli", { rice: 15, uradDal: 5 }, { photo: "u-idli2" }),
  D("dosa", "Plain dosa", "1 dosa", { rice: 30, uradDal: 10, oil: 5 }),
  D("masala-dosa", "Masala dosa", "1 dosa", { rice: 30, uradDal: 10, potato: 80, onion: 20, oil: 8 }),
  D("vada", "Medu vada", "1 vada", { uradDal: 25, oil: 8 }),
  D("poha", "Poha", "1 plate (180 g)", { poha: 50, peanuts: 10, onion: 30, oil: 5 }, { photo: "u-poha" }),
  D("upma", "Rava upma", "1 plate (180 g)", { rava: 50, onion: 20, peas: 20, oil: 7 }, { photo: "upma" }),
  D("chilla", "Moong dal chilla", "1 chilla", { moongDal: 40, oil: 3 }, { photo: "moong-chilla" }),
  D("omelette", "Omelette", "2 eggs", { egg: 100, onion: 20, oil: 5 }, { photo: "veg-omelette" }),
  D("boiled-egg", "Boiled egg", "1 egg", { egg: 50 }),
  D("oats", "Oats porridge with milk", "1 bowl", { oats: 40, milk: 200 }, { photo: "oatmeal" }),

  // Dals and curries
  D("dal", "Dal (toor / moong)", "1 katori (150 g)", { toorDal: 30, tomato: 20, oil: 5 }, { photo: "dal-tadka", aka: "dal tadka fry pappu paruppu" }),
  D("sambar", "Sambar", "1 katori (150 g)", { toorDal: 20, drumstick: 30, tomato: 30, onion: 20, oil: 3 }, { photo: "sambar" }),
  D("rasam", "Rasam", "1 katori (150 g)", { toorDal: 5, tomato: 50, oil: 3 }, { photo: "rasam" }),
  D("rajma", "Rajma", "1 katori (150 g)", { rajma: 35, onion: 30, tomato: 30, oil: 5 }, { photo: "rajma-rice" }),
  D("chole", "Chole / chana masala", "1 katori (150 g)", { chickpeas: 35, onion: 30, tomato: 30, oil: 7 }, { photo: "u-chole" }),
  D("dal-makhani", "Dal makhani", "1 katori (150 g)", { uradDal: 30, rajma: 10, ghee: 8, milk: 20 }),
  D("kadhi", "Kadhi", "1 katori (150 g)", { curd: 100, besan: 15, oil: 5 }),
  D("sprouts", "Sprouts", "1 katori (100 g)", { moongSprouts: 100 }, { photo: "sprouts-chaat" }),

  // Vegetables
  D("mixed-sabzi", "Mixed veg sabzi", "1 katori (150 g)", { cauliflower: 50, beans: 40, carrot: 30, peas: 30, oil: 7 }, { aka: "poriyal palya thoran" }),
  D("aloo-sabzi", "Aloo sabzi", "1 katori (150 g)", { potato: 120, tomato: 20, oil: 7 }, { aka: "potato" }),
  D("bhindi", "Bhindi sabzi", "1 katori (150 g)", { okra: 120, onion: 20, oil: 7 }, { aka: "okra ladies finger" }),
  D("palak-paneer", "Palak paneer", "1 katori (150 g)", { spinach: 150, paneer: 50, onion: 20, oil: 5 }, { photo: "palak-paneer" }),
  D("paneer-curry", "Paneer curry (restaurant)", "1 katori (150 g)", { paneer: 75, tomato: 60, onion: 30, ghee: 12, milk: 30 }, { aka: "paneer butter masala shahi" }),
  D("paneer-bhurji", "Paneer bhurji", "1 katori (120 g)", { paneer: 80, onion: 30, tomato: 30, oil: 5 }, { photo: "paneer-bhurji" }),
  D("salad", "Salad", "1 bowl (150 g)", { cucumber: 50, tomato: 50, onion: 20, carrot: 30 }, { aka: "kachumber" }),

  // Meat, fish and egg
  D("chicken-curry", "Chicken curry", "1 katori (150 g)", { chicken: 100, onion: 40, tomato: 30, oil: 8 }, { photo: "chicken-curry" }),
  D("butter-chicken", "Butter chicken", "1 katori (150 g)", { chicken: 100, tomato: 60, ghee: 12, milk: 30 }),
  D("tandoori", "Tandoori chicken", "1 leg piece", { chicken: 120, curd: 20 }, { photo: "tandoori-chicken" }),
  D("egg-curry", "Egg curry", "2 eggs with gravy", { egg: 100, onion: 40, tomato: 30, oil: 7 }, { photo: "egg-curry" }),
  D("fish-curry", "Fish curry", "1 katori (150 g)", { fish: 100, onion: 30, tomato: 30, coconut: 15, oil: 7 }),
  D("fish-fry", "Fish fry", "1 piece", { fish: 80, riceFlour: 5, oil: 8 }, { photo: "grilled-fish" }),
  D("mutton-curry", "Mutton curry", "1 katori (150 g)", { mutton: 100, onion: 40, tomato: 30, oil: 10 }, { photo: "mutton-curry" }),
  D("chicken-biryani", "Chicken biryani", "1 plate (300 g)", { rice: 75, chicken: 100, onion: 40, curd: 30, ghee: 8, oil: 5 }, { photo: "biryani" }),
  D("veg-biryani", "Veg biryani / pulao", "1 plate (250 g)", { rice: 75, peas: 30, carrot: 30, onion: 30, oil: 10 }),
  D("khichdi", "Khichdi", "1 katori (200 g)", { rice: 30, moongDal: 25, ghee: 5 }, { photo: "pongal" }),
  D("curd-rice", "Curd rice", "1 katori (200 g)", { rice: 30, curd: 100 }, { photo: "curd-rice" }),

  // Dairy, drinks, fruit and snacks
  D("curd", "Curd / dahi", "1 katori (100 g)", { curd: 100 }, { aka: "yogurt mosaru thayir" }),
  D("raita", "Raita", "1 katori (130 g)", { curd: 100, cucumber: 30 }),
  D("buttermilk", "Buttermilk / chaas", "1 glass", { curd: 60 }, { photo: "buttermilk", aka: "majjige moru lassi" }),
  D("milk", "Milk", "1 glass (200 ml)", { milk: 200 }),
  D("tea", "Tea with milk and sugar", "1 cup", { milk: 50, sugar: 8 }, { aka: "chai" }),
  D("coffee", "Filter coffee with sugar", "1 cup", { milk: 100, sugar: 8 }),
  D("banana", "Banana", "1 medium", { banana: 100 }),
  D("apple", "Apple", "1 medium", { apple: 150 }),
  D("peanuts", "Peanuts", "1 handful (30 g)", { peanuts: 30 }),
  D("roasted-chana", "Roasted chana", "1 handful (30 g)", { roastedChana: 30 }),
  D("samosa", "Samosa", "1 samosa", { maida: 30, potato: 50, peas: 10, oil: 15 }),
  D("pakora", "Pakora / bajji", "5 pieces", { besan: 30, onion: 40, oil: 12 }, { aka: "bhaji pakoda bonda" }),
  D("sweet", "Indian sweet (ladoo, burfi)", "1 piece", { besan: 10, sugar: 15, ghee: 6 }, { aka: "mithai" }),
];

/** Dishes that suit the person's diet: no meat or egg for vegetarians, no dairy for vegans, no roots for Jain food. */
export function dishesFor(diet: Diet): Dish[] {
  return DISHES.filter((d) => {
    const fs = foodsIn(d.g);
    if (diet === "non") return true;
    if (fs.some((x) => x.diet === "meat")) return false;
    if (diet === "egg") return true;
    if (fs.some((x) => x.diet === "egg")) return false;
    if (diet === "vegan") return fs.every((x) => x.diet === "plant");
    if (diet === "jain") return !fs.some((x) => x.root);
    return true;
  });
}

/** Simple search on name and other names. */
export function searchDishes(list: Dish[], q: string): Dish[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((d) => {
    const hay = `${d.n} ${d.aka ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** A scan item for `count` portions of a dish. Picked by hand, so the range is a single number. */
export function dishItem(d: Dish, count = 1): ScanItem {
  const n = nutritionOf(d.g);
  const k = Math.round(n.k * count);
  return {
    name: d.n,
    portion: count === 1 ? d.unit : `${count} × ${d.unit}`,
    kcalLow: k,
    kcalHigh: k,
    protein: Math.round(n.p * count),
    carbs: Math.round(n.c * count),
    fat: Math.round(n.f * count),
  };
}
