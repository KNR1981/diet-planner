import manifest from "@/data/food-photos.manifest.json";
import type { Diet } from "./types";

export interface FoodPhoto {
  slug: string;
  src: string;
  width: number;
  height: number;
  title: string;
  page: string;
  license: string;
  artist: string;
}

type PhotoDiet = "veg" | "egg" | "non";

/**
 * Keywords used to map a dish name (often AI-written) to the closest photo.
 * `diet` stops a meat or egg photo being shown for a vegetarian dish.
 * Keys starting with "~" are bare ingredients: any dish-name match beats them.
 */
const META: Record<string, { diet: PhotoDiet; keys: string[] }> = {
  idli: { diet: "veg", keys: ["idli", "idly"] },
  dosa: { diet: "veg", keys: ["dosa", "dosai", "masala dosa"] },
  poha: { diet: "veg", keys: ["poha", "aval", "avalakki", "chivda"] },
  upma: { diet: "veg", keys: ["upma", "uppittu", "uppumavu", "oats upma", "rava upma"] },
  pongal: { diet: "veg", keys: ["pongal", "khichdi", "khichri"] },
  pesarattu: { diet: "veg", keys: ["pesarattu", "moong dosa", "green gram dosa"] },
  biryani: { diet: "non", keys: ["biryani", "biriyani"] },
  "curd-rice": { diet: "veg", keys: ["curd rice", "thayir sadam", "dahi rice", "mosaru anna"] },
  sambar: { diet: "veg", keys: ["sambar", "sambhar"] },
  rasam: { diet: "veg", keys: ["rasam"] },
  chole: { diet: "veg", keys: ["chole", "chana masala", "chickpea curry", "~chana", "~chickpea"] },
  "chicken-tikka": { diet: "non", keys: ["chicken tikka", "chicken kebab", "chicken kabab"] },
  "tandoori-chicken": { diet: "non", keys: ["tandoori chicken", "grilled chicken", "roast chicken"] },
  "egg-curry": { diet: "egg", keys: ["egg curry", "anda curry", "egg masala", "egg roast"] },
  omelette: { diet: "egg", keys: ["omelette", "omelet", "boiled egg", "~eggs"] },
  paratha: { diet: "veg", keys: ["paratha", "parantha", "prantha", "thepla"] },
  thali: { diet: "veg", keys: ["thali", "meals plate"] },
  salad: { diet: "veg", keys: ["salad", "kachumber", "koshimbir"] },
  "fruit-bowl": { diet: "veg", keys: ["~fruit", "~fruits", "~apple", "~papaya", "~guava", "~watermelon"] },
  oatmeal: { diet: "veg", keys: ["oatmeal", "porridge", "~oats"] },
  "mutton-curry": { diet: "non", keys: ["~mutton", "~lamb", "~goat", "~keema"] },
  "palak-paneer": { diet: "veg", keys: ["palak paneer", "saag paneer", "spinach paneer", "~palak"] },
  "paneer-tikka": { diet: "veg", keys: ["paneer tikka", "~paneer"] },
  "dal-tadka": { diet: "veg", keys: ["dal tadka", "dal fry", "~dal", "~daal", "~lentil", "~lentils"] },
  "rajma-rice": { diet: "veg", keys: ["rajma", "kidney bean", "kidney beans"] },
  "chicken-curry": { diet: "non", keys: ["chicken curry", "chicken masala", "chicken stew", "~chicken"] },
  "jowar-roti": { diet: "veg", keys: ["~jowar", "bhakri", "bhakar", "bajra roti", "ragi roti", "millet roti"] },
  phulka: { diet: "veg", keys: ["phulka", "~roti", "chapati", "chapathi"] },
  "sprouts-chaat": { diet: "veg", keys: ["~sprouts", "~sprout", "chaat", "usal", "misal"] },
  "moong-chilla": { diet: "veg", keys: ["chilla", "cheela", "chila", "~besan"] },
  "ragi-dosa": { diet: "veg", keys: ["ragi dosa", "~ragi", "nachni"] },
  "egg-bhurji": { diet: "egg", keys: ["egg bhurji", "anda bhurji", "scrambled egg", "scrambled eggs"] },
  "paneer-bhurji": { diet: "veg", keys: ["paneer bhurji"] },
  "dal-rice": { diet: "veg", keys: ["dal rice", "dal chawal", "dal bhat"] },
  buttermilk: { diet: "veg", keys: ["buttermilk", "chaas", "majjige", "lassi"] },
  smoothie: { diet: "veg", keys: ["smoothie", "shake"] },
  "greek-yogurt": { diet: "veg", keys: ["greek yogurt", "hung curd", "~yogurt", "~curd", "~dahi", "raita"] },
  "tofu-stirfry": { diet: "veg", keys: ["~tofu", "stir-fry", "stir fry"] },
  "grilled-fish": { diet: "non", keys: ["~fish", "~salmon", "~rohu", "~basa", "~seer", "~pomfret", "~mackerel", "~prawn", "~prawns"] },
  sandwich: { diet: "veg", keys: ["sandwich", "~toast"] },
  shakshuka: { diet: "egg", keys: ["shakshuka", "baked eggs"] },
  "burrito-bowl": { diet: "non", keys: ["burrito bowl", "burrito"] },
  "greek-salad": { diet: "veg", keys: ["greek salad", "feta salad"] },
  "teriyaki-tofu": { diet: "veg", keys: ["teriyaki", "tofu bowl", "tofu rice bowl"] },
  "pesto-pasta": { diet: "veg", keys: ["pesto", "~pasta", "~penne", "~spaghetti"] },
  "green-curry": { diet: "veg", keys: ["green curry", "thai curry", "red curry"] },
  "overnight-oats": { diet: "veg", keys: ["overnight oats", "oats bowl"] },
  "chicken-stirfry": { diet: "non", keys: ["chicken stir-fry", "chicken stir fry", "chicken and broccoli"] },
  "falafel-wrap": { diet: "veg", keys: ["falafel", "hummus wrap", "~wrap", "~wraps"] },
  "fried-rice": { diet: "veg", keys: ["fried rice"] },
  "lemon-fish": { diet: "non", keys: ["grilled fish", "roasted fish", "lemon fish", "baked fish"] },
  quesadilla: { diet: "veg", keys: ["quesadilla"] },
  minestrone: { diet: "veg", keys: ["minestrone", "~soup"] },
  "veg-omelette": { diet: "egg", keys: ["spinach omelette", "mushroom omelette", "vegetable omelette"] },
  parfait: { diet: "veg", keys: ["parfait", "yogurt bowl"] },};

export const PHOTOS: FoodPhoto[] = manifest;
const BY_SLUG = new Map(PHOTOS.map((p) => [p.slug, p]));

export function photoBySlug(slug: string | null | undefined): FoodPhoto | null {
  return (slug && BY_SLUG.get(slug)) || null;
}

const MEAT = /\b(chicken|mutton|lamb|goat|keema|fish|prawns?|shrimps?|crab|meat|salmon|tuna|rohu|basa|seer|pomfret|mackerel)\b/;
const EGG = /\b(eggs?|omelett?e|anda)\b/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const INDEX = Object.entries(META)
  .filter(([slug]) => BY_SLUG.has(slug))
  .flatMap(([slug, m]) =>
    m.keys.map((raw) => {
      const weak = raw.startsWith("~");
      const k = weak ? raw.slice(1) : raw;
      return { slug, diet: m.diet, weak, re: new RegExp(`\\b${esc(k)}(?:e?s)?\\b`), len: k.length };
    }),
  );

/**
 * Closest photo for a dish name. A dish-name match beats a bare ingredient
 * ("Chicken biryani" → biryani); then the dish named first wins ("Rajma with
 * brown rice and kachumber" → rajma); then the longest keyword. Returns null when
 * nothing fits, so the UI shows the illustrated fallback rather than a wrong dish.
 */
export function matchPhoto(name: string, userDiet?: Diet): string | null {
  const s = name.toLowerCase();
  const hasMeat = MEAT.test(s), hasEgg = EGG.test(s);
  const vegUser = userDiet === "veg" || userDiet === "vegan" || userDiet === "jain";
  let best: { slug: string; weak: boolean; pos: number; len: number } | null = null;
  for (const k of INDEX) {
    if (k.diet === "non" && (!hasMeat || vegUser || userDiet === "egg")) continue;
    if (k.diet === "egg" && (!hasEgg || vegUser)) continue;
    const m = k.re.exec(s);
    if (!m) continue;
    const better =
      !best ||
      (best.weak && !k.weak) ||
      (best.weak === k.weak && (m.index < best.pos || (m.index === best.pos && k.len > best.len)));
    if (better) best = { slug: k.slug, weak: k.weak, pos: m.index, len: k.len };
  }
  return best?.slug ?? null;
}

const LICENSE_URLS: Record<string, string> = {
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "Unsplash License": "https://unsplash.com/license",
};

export function licenseUrl(license: string): string | null {
  return LICENSE_URLS[license] ?? null;
}
