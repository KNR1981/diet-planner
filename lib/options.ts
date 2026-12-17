import type { Diet } from "./types";

/** value, label, optional photo slug (public/food), optional hint line. */
export interface Opt {
  v: string;
  l: string;
  photo?: string;
  /** Protein diet tag: v = plant, d = dairy, e = egg, m = meat/fish. */
  tag?: "v" | "d" | "e" | "m";
  hint?: string;
}

export const OPTS = {
  sex: [{ v: "m", l: "Male" }, { v: "f", l: "Female" }],
  act: [
    { v: "1.2", l: "Mostly sitting", hint: "Desk job, little walking" },
    { v: "1.375", l: "On my feet sometimes", hint: "Some walking most days" },
    { v: "1.55", l: "Lots of walking", hint: "On the move much of the day" },
    { v: "1.725", l: "Physical work", hint: "Labour, farming, delivery" },
  ],
  goal: [
    { v: "lose", l: "Lose fat", photo: "salad", hint: "A gentle cut, at most 500 kcal a day" },
    { v: "cut", l: "Low calorie, high protein", photo: "paneer-bhurji", hint: "Lose fat, keep muscle: 2 g protein per kg" },
    { v: "keep", l: "Stay the same", photo: "thali", hint: "Eat what your body uses" },
    { v: "gain", l: "Build muscle", photo: "paneer-tikka", hint: "300 kcal extra, high protein" },
  ],
  days: ["7", "14", "30", "60", "90"].map((d) => ({ v: d, l: `${d} days` })),
  diet: [
    { v: "veg", l: "Vegetarian", photo: "thali", hint: "Dairy, no egg or meat" },
    { v: "egg", l: "Eggetarian", photo: "egg-curry", hint: "Vegetarian plus eggs" },
    { v: "non", l: "Non-veg", photo: "chicken-curry", hint: "Chicken, fish, mutton" },
    { v: "vegan", l: "Vegan", photo: "teriyaki-tofu", hint: "No dairy, egg or meat" },
    { v: "jain", l: "Jain", photo: "dal-rice", hint: "No onion, garlic or roots" },
  ],
  cuisine: [
    { v: "south", l: "South Indian", photo: "idli" },
    { v: "north", l: "North Indian", photo: "paratha" },
    { v: "mixed", l: "Mixed Indian", photo: "dal-tadka" },
    { v: "global", l: "Continental", photo: "sandwich" },
  ],
  style: [
    { v: "balanced", l: "Balanced" },
    { v: "protein", l: "High-protein" },
    { v: "lowcarb", l: "Lower-carb" },
  ],
  prot: [
    { v: "paneer", l: "Paneer", tag: "d", photo: "paneer-tikka" },
    { v: "tofu", l: "Tofu", tag: "v", photo: "tofu-stirfry" },
    { v: "soya", l: "Soya chunks", tag: "v" },
    { v: "dal", l: "Dal / lentils", tag: "v", photo: "dal-tadka" },
    { v: "chana", l: "Chickpeas", tag: "v", photo: "chole" },
    { v: "rajma", l: "Rajma", tag: "v", photo: "rajma-rice" },
    { v: "curd", l: "Curd / Greek yogurt", tag: "d", photo: "greek-yogurt" },
    { v: "eggs", l: "Eggs", tag: "e", photo: "omelette" },
    { v: "chicken", l: "Chicken", tag: "m", photo: "tandoori-chicken" },
    { v: "fish", l: "Fish", tag: "m", photo: "grilled-fish" },
    { v: "prawns", l: "Prawns", tag: "m" },
    { v: "mutton", l: "Mutton", tag: "m", photo: "mutton-curry" },
  ],
  grain: [
    { v: "brown rice", l: "Brown rice" },
    { v: "millets", l: "Millets" },
    { v: "jowar", l: "Jowar", photo: "jowar-roti" },
    { v: "ragi", l: "Ragi", photo: "ragi-dosa" },
    { v: "oats", l: "Oats", photo: "oatmeal" },
    { v: "quinoa", l: "Quinoa" },
    { v: "pasta", l: "Wholewheat pasta" },
    { v: "bread", l: "Wholewheat bread" },
    { v: "roti", l: "Whole-wheat roti", photo: "phulka" },
    { v: "poha", l: "Poha", photo: "poha" },
    { v: "white rice", l: "White rice", photo: "curd-rice" },
  ],
  veg: [
    { v: "spinach", l: "Spinach" },
    { v: "broccoli", l: "Broccoli" },
    { v: "capsicum", l: "Capsicum" },
    { v: "carrot", l: "Carrot" },
    { v: "beans", l: "Beans" },
    { v: "cabbage", l: "Cabbage" },
    { v: "cauliflower", l: "Cauliflower" },
    { v: "tomato", l: "Tomato" },
    { v: "cucumber", l: "Cucumber" },
    { v: "mushroom", l: "Mushroom" },
    { v: "bottle gourd", l: "Bottle gourd" },
    { v: "okra", l: "Okra" },
    { v: "zucchini", l: "Zucchini" },
    { v: "peas", l: "Peas" },
    { v: "sweet potato", l: "Sweet potato" },
  ],
  avoid: [
    { v: "nuts", l: "Nuts" }, { v: "dairy", l: "Dairy" }, { v: "gluten", l: "Gluten" },
    { v: "soy", l: "Soy" }, { v: "shellfish", l: "Shellfish" }, { v: "onion and garlic", l: "Onion & garlic" },
  ],
  meals: [{ v: "3", l: "3 meals" }, { v: "4", l: "3 + a snack" }, { v: "5", l: "3 + 2 snacks" }],
  cook: [
    { v: "15", l: "Quick and easy", photo: "poha", hint: "Under 20 min · Few steps, one pan" },
    { v: "30", l: "Medium", photo: "dal-tadka", hint: "20 to 40 min · A proper home meal" },
    { v: "45", l: "I enjoy cooking", photo: "rajma-rice", hint: "40 min and more · Slow curries, bakes" },
  ],
  mix: [{ v: "both", l: "Indian, with some world" }, { v: "indian", l: "Only Indian" }, { v: "world", l: "Mostly world" }],
  fruit: [
    { v: "banana", l: "Banana" }, { v: "apple", l: "Apple" }, { v: "papaya", l: "Papaya" }, { v: "orange", l: "Orange" },
    { v: "berries", l: "Berries" }, { v: "mango", l: "Mango" }, { v: "pomegranate", l: "Pomegranate" }, { v: "guava", l: "Guava" },
    { v: "watermelon", l: "Watermelon" },
  ],
  /** Where people buy groceries. `hint` holds the group. */
  shops: [
    { v: "DMart", l: "DMart", hint: "Supermarkets" }, { v: "More", l: "More", hint: "Supermarkets" },
    { v: "Reliance Smart", l: "Reliance Smart", hint: "Supermarkets" }, { v: "Pure O Natural", l: "Pure O Natural", hint: "Supermarkets" },
    { v: "KPN Fresh", l: "KPN Fresh", hint: "Supermarkets" }, { v: "Nature's Basket", l: "Nature's Basket", hint: "Supermarkets" },
    { v: "BigBasket", l: "BigBasket", hint: "Delivery apps" }, { v: "Blinkit", l: "Blinkit", hint: "Delivery apps" },
    { v: "Zepto", l: "Zepto", hint: "Delivery apps" }, { v: "Swiggy Instamart", l: "Swiggy Instamart", hint: "Delivery apps" },
    { v: "Local sabzi market", l: "Local sabzi market", hint: "Nearby" }, { v: "Kirana store", l: "Kirana store", hint: "Nearby" },
  ],
  budget: [
    { v: "low", l: "Tight", hint: "₹" },
    { v: "mid", l: "Moderate", hint: "₹₹" },
    { v: "any", l: "No limit", hint: "₹₹₹" },
  ],
  health: [
    { v: "pregnancy", l: "Pregnant or breastfeeding" },
    { v: "diabetes", l: "Diabetes" },
    { v: "heart", l: "Heart condition" },
    { v: "kidney", l: "Kidney condition" },
  ],
} satisfies Record<string, Opt[]>;

export type OptKey = keyof typeof OPTS;

export function label(k: OptKey, v: string): string {
  return (OPTS[k] as Opt[]).find((o) => o.v === v)?.l ?? v;
}

/** Whether a protein with this tag fits the diet. */
export function allowProtein(tag: Opt["tag"], diet: Diet): boolean {
  if (tag === "v") return true;
  if (tag === "d") return diet !== "vegan";
  if (tag === "e") return diet === "egg" || diet === "non";
  if (tag === "m") return diet === "non";
  return false;
}

export function proteinTag(v: string): Opt["tag"] {
  return OPTS.prot.find((o) => o.v === v)?.tag;
}
