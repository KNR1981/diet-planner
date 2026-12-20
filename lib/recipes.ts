import { foodsIn, nutritionOf, type Allergen, type Grams } from "./foods";
import { MEAL_SPLIT, type Targets } from "./nutrition";
import { scaleQty } from "./quantity";
import type { DayPlan, Diet, Meal, Profile } from "./types";

type MealType = "b" | "l" | "d" | "s";

export interface Recipe {
  t: MealType;
  /** A world (non-Indian) recipe. */
  w?: boolean;
  n: string;
  ok: Diet[];
  /** kcal, protein, carbs, fat for one portion: worked out from `g`, never typed in. */
  k: number; p: number; c: number; f: number;
  pl: [veg: number, grain: number, protein: number];
  /** Cooking time in minutes, after any overnight soaking named in the ingredients. */
  m: number;
  i: [item: string, qty: string][];
  st: string[];
  photo: string | null;
  /** Ingredient weights for one portion, in grams (see lib/foods.ts). */
  g: Grams;
}

type RecipeData = Omit<Recipe, "k" | "p" | "c" | "f">;

/**
 * Built-in recipes, used when the AI isn't available. Simple home cooking with
 * groceries any Indian shop stocks. Indian dishes follow the ICMR-NIN Dietary
 * Guidelines for Indians (2024): little oil, no added sugar, whole grains and
 * millets, and a dal, dairy, egg or meat in every meal.
 */
const DATA: RecipeData[] = [
  { t: "b", n: "Moong dal chilla with mint curd", ok: ["veg", "egg", "non", "jain"], pl: [45, 25, 30], m: 20, photo: "moong-chilla",
    g: { moongDal: 80, spinach: 30, cabbage: 30, curd: 100, herbs: 5, oil: 5 },
    i: [["Yellow moong dal, soaked 4 h", "80 g"], ["Spinach and cabbage, chopped", "1 cup (60 g)"], ["Green chilli, cumin seeds", "to taste"], ["Thick curd", "100 g"], ["Mint leaves", "a handful"], ["Oil", "1 tsp"]],
    st: ["Grind the soaked dal with chilli and cumin into a pourable batter.", "Stir in spinach and cabbage, add salt.", "Spread thin on a hot tawa with a few drops of oil and cook 2 minutes a side.", "Blend curd with mint for the dip."] },
  { t: "b", n: "Ragi dosa with sambar", ok: ["veg", "egg", "non", "vegan"], pl: [40, 40, 20], m: 25, photo: "ragi-dosa",
    g: { ragi: 50, riceFlour: 20, toorDal: 30, drumstick: 40, carrot: 30, tomato: 30, oil: 5 },
    i: [["Ragi flour", "50 g"], ["Rice flour", "20 g"], ["Toor dal (for sambar)", "30 g"], ["Drumstick, carrot and tomato", "1 cup (100 g)"], ["Sambar powder, tamarind", "1 tsp each"], ["Oil", "1 tsp"]],
    st: ["Mix ragi and rice flour with water and salt into a thin batter; rest 10 minutes.", "Pressure-cook dal with vegetables, then simmer with tamarind and sambar powder.", "Pour thin dosas on a hot tawa and serve with sambar."] },
  { t: "b", n: "Masala egg bhurji with multigrain toast", ok: ["egg", "non"], pl: [35, 30, 35], m: 15, photo: "egg-bhurji",
    g: { egg: 150, onion: 40, tomato: 40, capsicum: 20, bread: 60, oil: 5 },
    i: [["Eggs", "3"], ["Onion, tomato and capsicum, chopped", "1 cup (100 g)"], ["Multigrain bread", "2 slices"], ["Turmeric, chilli, coriander", "to taste"], ["Oil", "1 tsp"]],
    st: ["Sauté onion, capsicum and tomato in oil with spices.", "Add beaten eggs and scramble on low heat until just set.", "Serve with toasted bread."] },
  { t: "b", n: "Oats with milk, banana and almonds", ok: ["veg", "egg", "non", "jain"], pl: [30, 45, 25], m: 8, photo: "oatmeal",
    g: { oats: 50, milk: 250, banana: 80, almonds: 10 },
    i: [["Rolled oats", "50 g"], ["Toned milk", "250 ml"], ["Banana", "1 small"], ["Almonds, chopped", "8 (10 g)"], ["Cardamom or cinnamon", "a pinch"]],
    st: ["Simmer the oats in the milk for 4 to 5 minutes, stirring, until creamy.", "Add the cardamom and half the banana, mashed. It sweetens the oats, so no sugar is needed.", "Top with the rest of the banana and the almonds."] },
  { t: "b", n: "Vegetable oats upma", ok: ["veg", "egg", "non", "vegan"], pl: [45, 40, 15], m: 15, photo: "upma",
    g: { oats: 60, peas: 30, carrot: 30, beans: 40, peanuts: 10, oil: 5 },
    i: [["Rolled oats", "60 g"], ["Peas, carrot and beans, chopped", "1 cup (100 g)"], ["Mustard seeds, curry leaves, chilli", "1 tsp"], ["Roasted peanuts", "1 tbsp (10 g)"], ["Oil", "1 tsp"]],
    st: ["Dry-roast oats for 2 minutes and set aside.", "Temper mustard seeds and curry leaves, then cook the vegetables until tender.", "Add oats and hot water, stir until soft, and top with peanuts."] },
  { t: "l", n: "Dal tadka, phulkas and sabzi", ok: ["veg", "egg", "non", "vegan", "jain"], pl: [45, 30, 25], m: 30, photo: "dal-tadka",
    g: { toorDal: 60, atta: 60, bottleGourd: 150, tomato: 30, oil: 10 },
    i: [["Toor or moong dal", "60 g"], ["Whole-wheat atta", "60 g (2 phulkas)"], ["Seasonal sabzi: beans or bottle gourd", "1.5 cups (150 g)"], ["Cumin, hing, tomato", "for tadka"], ["Oil or ghee", "2 tsp"]],
    st: ["Pressure-cook the dal with turmeric until soft.", "Make a tadka of cumin, hing and tomato and pour over the dal.", "Cook the sabzi with light spices; roll and puff the phulkas."] },
  { t: "l", n: "Rajma with brown rice and kachumber", ok: ["veg", "egg", "non", "vegan"], pl: [40, 35, 25], m: 40, photo: "rajma-rice",
    g: { rajma: 70, brownRice: 60, onion: 70, tomato: 70, cucumber: 60, garlic: 5, ginger: 5, oil: 10 },
    i: [["Rajma, soaked overnight", "70 g dry"], ["Brown rice", "60 g dry"], ["Onion, tomato, ginger-garlic", "1 cup (110 g)"], ["Cucumber, onion, tomato, lemon", "1 cup (100 g)"], ["Oil", "2 tsp"]],
    st: ["Pressure-cook rajma until very soft.", "Cook a masala of onion, tomato and ginger-garlic, add rajma and simmer 10 minutes.", "Serve with brown rice and a lemony kachumber salad."] },
  { t: "l", n: "Paneer tikka millet bowl", ok: ["veg", "egg", "non", "jain"], pl: [45, 25, 30], m: 30, photo: "paneer-tikka",
    g: { paneer: 120, greekYogurt: 45, foxtailMillet: 50, capsicum: 60, tomato: 50, cucumber: 40, herbs: 10 },
    i: [["Paneer", "120 g"], ["Hung curd, tikka spices", "3 tbsp"], ["Foxtail millet", "50 g dry"], ["Capsicum, tomato, cucumber", "1.5 cups (150 g)"], ["Mint chutney", "2 tbsp"]],
    st: ["Marinate paneer and capsicum in spiced curd for 15 minutes.", "Grill or pan-roast until charred at the edges.", "Serve over cooked millet with salad and mint chutney."] },
  { t: "l", n: "Chicken curry with jowar rotis and salad", ok: ["non"], pl: [40, 30, 30], m: 40, photo: "chicken-curry",
    g: { chicken: 150, jowar: 60, onion: 60, tomato: 40, garlic: 5, ginger: 5, cucumber: 50, carrot: 50, oil: 10 },
    i: [["Chicken, skinless", "150 g"], ["Jowar flour", "60 g (2 rotis)"], ["Onion, tomato, ginger-garlic", "1 cup (110 g)"], ["Curry spices", "1 tbsp"], ["Cucumber-carrot salad", "1 cup (100 g)"], ["Oil", "2 tsp"]],
    st: ["Brown onion and ginger-garlic, add tomato and spices, cook to a thick masala.", "Add chicken and simmer covered for 20 minutes.", "Make jowar rotis on a hot tawa and serve with salad."] },
  { t: "s", n: "Roasted chana and an apple", ok: ["veg", "egg", "non", "vegan", "jain"], pl: [50, 0, 50], m: 2, photo: "fruit-bowl",
    g: { roastedChana: 30, apple: 150 },
    i: [["Roasted chana", "30 g"], ["Apple", "1 medium"]],
    st: ["Pack the chana; slice the apple.", "Eat slowly with a glass of water."] },
  { t: "s", n: "Sprouts chaat", ok: ["veg", "egg", "non", "vegan"], pl: [50, 0, 50], m: 10, photo: "sprouts-chaat",
    g: { moongSprouts: 100, onion: 20, tomato: 20, cucumber: 20 },
    i: [["Moong sprouts, steamed", "1 cup (100 g)"], ["Onion, tomato, cucumber, chopped", "0.5 cup (60 g)"], ["Lemon, chaat masala, coriander", "to taste"]],
    st: ["Steam sprouts for 5 minutes and let them cool.", "Toss with the vegetables, lemon and chaat masala."] },
  { t: "s", n: "Greek yogurt with banana and seeds", ok: ["veg", "egg", "non", "jain"], pl: [45, 0, 55], m: 3, photo: "greek-yogurt",
    g: { greekYogurt: 150, banana: 80, flaxSeeds: 10 },
    i: [["Greek yogurt or hung curd", "150 g"], ["Banana", "1 small"], ["Flax or pumpkin seeds", "1 tbsp (10 g)"]],
    st: ["Slice the banana over the yogurt.", "Top with the seeds."] },
  { t: "d", n: "Palak paneer with jowar rotis", ok: ["veg", "egg", "non"], pl: [50, 25, 25], m: 30, photo: "palak-paneer",
    g: { spinach: 250, paneer: 100, onion: 30, tomato: 40, garlic: 5, jowar: 50, oil: 5 },
    i: [["Spinach", "250 g"], ["Paneer", "100 g"], ["Onion, tomato, garlic", "0.5 cup (75 g)"], ["Jowar flour", "50 g (2 small rotis)"], ["Oil", "1 tsp"]],
    st: ["Blanch spinach for 2 minutes and blend smooth.", "Cook onion, garlic and tomato, add the spinach purée and simmer.", "Add paneer cubes for the last 3 minutes; serve with jowar rotis."] },
  { t: "d", n: "Grilled fish, sautéed veg and millet", ok: ["non"], pl: [45, 25, 30], m: 30, photo: "grilled-fish",
    g: { fish: 150, broccoli: 60, beans: 50, carrot: 40, garlic: 3, littleMillet: 40, oil: 10 },
    i: [["Fish fillet (rohu, basa or seer)", "150 g"], ["Lemon, turmeric, chilli, garlic", "for marinade"], ["Broccoli, beans, carrot", "1.5 cups (150 g)"], ["Little millet", "40 g dry"], ["Oil", "2 tsp"]],
    st: ["Marinate the fish for 10 minutes and pan-grill 3–4 minutes a side.", "Sauté the vegetables with garlic and pepper.", "Serve with cooked millet."] },
  { t: "d", n: "Tofu and veg stir-fry with quinoa", ok: ["veg", "egg", "non", "vegan"], pl: [50, 25, 25], m: 25, photo: "tofu-stirfry",
    g: { tofu: 150, capsicum: 50, broccoli: 50, mushroom: 50, quinoa: 45, soySauce: 15, garlic: 5, ginger: 5, oil: 10 },
    i: [["Firm tofu", "150 g"], ["Capsicum, broccoli, mushroom", "1.5 cups (150 g)"], ["Quinoa", "45 g dry"], ["Soy sauce", "1 tbsp"], ["Garlic and ginger", "1 tsp each"], ["Oil", "2 tsp"]],
    st: ["Rinse and cook the quinoa.", "Pan-fry tofu cubes until golden and set aside.", "Stir-fry the vegetables with garlic and ginger, return the tofu and toss with soy sauce."] },
  { t: "d", n: "Moong dal khichdi with curd and salad", ok: ["veg", "egg", "non", "jain"], pl: [40, 35, 25], m: 25, photo: "pongal",
    g: { moongDal: 40, brownRice: 40, bottleGourd: 60, beans: 40, curd: 100, ghee: 5, cucumber: 100 },
    i: [["Moong dal", "40 g"], ["Brown rice or millet", "40 g"], ["Bottle gourd and beans", "1 cup (100 g)"], ["Curd", "100 g"], ["Cucumber, sliced", "1 cup (100 g)"], ["Ghee", "1 tsp"]],
    st: ["Wash dal and rice and pressure-cook with vegetables, turmeric and salt.", "Temper with cumin in ghee.", "Serve with curd and the cucumber."] },

  // Added Dec 2026: simple home dishes in the spirit of the free FSSAI and ICMR-NIN recipe books.
  { t: "b", n: "Pesarattu with ginger chutney", ok: ["veg", "egg", "non", "vegan"], pl: [30, 35, 35], m: 25, photo: "pesarattu",
    g: { wholeMoong: 70, rice: 15, onion: 20, ginger: 5, coconut: 15, oil: 5 },
    i: [["Whole green moong, soaked overnight", "70 g dry"], ["Rice, soaked with the moong", "15 g"], ["Ginger and green chilli", "1 inch, 1"], ["Onion, finely chopped", "2 tbsp (20 g)"], ["Grated coconut (for chutney)", "15 g"], ["Oil", "1 tsp"]],
    st: ["Grind the soaked moong and rice with ginger, chilli and salt into a smooth batter. No fermenting needed.", "Spread a ladle thin on a hot tawa, sprinkle onion and cook with a few drops of oil until crisp.", "Blend the coconut with a little ginger, salt and water for the chutney."] },
  { t: "b", n: "Idli with sambar and coconut chutney", ok: ["veg", "egg", "non", "vegan"], pl: [30, 45, 25], m: 20, photo: "u-idli2",
    g: { rice: 45, uradDal: 15, toorDal: 25, drumstick: 30, carrot: 20, onion: 25, tomato: 25, coconut: 15, oil: 5 },
    i: [["Idli batter (rice and urad dal), fermented overnight", "3 idlis"], ["Toor dal (for sambar)", "25 g"], ["Drumstick, carrot, onion and tomato", "1 cup (100 g)"], ["Sambar powder, tamarind", "1 tsp each"], ["Grated coconut (for chutney)", "15 g"], ["Oil", "1 tsp"]],
    st: ["Steam the idlis for 10–12 minutes.", "Pressure-cook the dal with the vegetables, then simmer with tamarind and sambar powder and temper with mustard seeds.", "Blend the coconut with roasted chana or a green chilli for the chutney."] },
  { t: "b", n: "Poha with peanuts and sprouts", ok: ["veg", "egg", "non", "vegan"], pl: [35, 45, 20], m: 15, photo: "u-poha",
    g: { poha: 50, moongSprouts: 50, peanuts: 15, onion: 30, peas: 30, oil: 5 },
    i: [["Thick poha", "50 g"], ["Moong sprouts", "0.5 cup (50 g)"], ["Peanuts", "15 g"], ["Onion, peas and green chilli", "0.5 cup (60 g)"], ["Mustard seeds, curry leaves, turmeric", "1 tsp"], ["Lemon and coriander", "to finish"], ["Oil", "1 tsp"]],
    st: ["Rinse the poha in a sieve and let it soften for 5 minutes.", "Fry the peanuts in the oil, then temper mustard seeds and curry leaves and cook the onion, peas and sprouts for 3 minutes.", "Add the poha, turmeric and salt, toss on low heat and finish with lemon and coriander."] },
  { t: "b", n: "Paneer bhurji with whole-wheat rotis", ok: ["veg", "egg", "non"], pl: [30, 35, 35], m: 20, photo: "paneer-bhurji",
    g: { paneer: 80, onion: 40, tomato: 40, capsicum: 30, atta: 50, oil: 5 },
    i: [["Paneer, crumbled", "80 g"], ["Onion, tomato and capsicum, chopped", "1 cup (110 g)"], ["Turmeric, chilli, garam masala", "to taste"], ["Whole-wheat atta", "50 g (2 rotis)"], ["Oil", "1 tsp"]],
    st: ["Cook the onion and capsicum in the oil, add tomato and spices and cook until soft.", "Stir in the paneer and heat through for 2 minutes. Don't overcook it or it turns rubbery.", "Serve with fresh rotis."] },
  { t: "b", n: "Methi besan paratha with curd", ok: ["veg", "egg", "non", "jain"], pl: [30, 45, 25], m: 30, photo: "paratha",
    g: { atta: 50, besan: 20, methi: 30, ghee: 10, curd: 150 },
    i: [["Whole-wheat atta", "50 g"], ["Besan", "20 g"], ["Fresh methi leaves, chopped", "0.5 cup (30 g)"], ["Ajwain, chilli powder, turmeric", "a pinch each"], ["Ghee or oil", "2 tsp"], ["Thick curd", "150 g"]],
    st: ["Knead the atta, besan, methi, spices and salt into a soft dough with water.", "Roll into two parathas and cook on a hot tawa, brushing each side with a little ghee.", "Serve hot with curd."] },
  { t: "l", n: "Chole with brown rice and salad", ok: ["veg", "egg", "non", "vegan"], pl: [35, 35, 30], m: 40, photo: "u-chole",
    g: { chickpeas: 60, brownRice: 50, onion: 70, tomato: 50, cucumber: 60, garlic: 5, ginger: 5, oil: 10 },
    i: [["Chickpeas, soaked overnight", "60 g dry"], ["Brown rice", "50 g dry"], ["Onion, tomato, ginger-garlic", "1 cup (110 g)"], ["Chole masala, amchur", "1 tbsp"], ["Cucumber, onion and lemon salad", "1 cup (80 g)"], ["Oil", "2 tsp"]],
    st: ["Pressure-cook the chickpeas until very soft.", "Cook onion, ginger-garlic and tomato with chole masala into a thick masala, add the chickpeas and simmer 10 minutes, mashing a few.", "Serve with brown rice and the salad."] },
  { t: "l", n: "Curd rice with chana sundal", ok: ["veg", "egg", "non", "jain"], pl: [25, 40, 35], m: 20, photo: "curd-rice",
    g: { rice: 50, curd: 200, cucumber: 40, pomegranate: 30, kalaChana: 40, coconut: 10, oil: 5 },
    i: [["Rice", "50 g dry"], ["Curd", "200 g"], ["Cucumber and pomegranate", "0.5 cup (70 g)"], ["Kala chana, soaked and boiled", "40 g dry"], ["Mustard seeds, curry leaves, green chilli", "1 tsp"], ["Grated coconut", "1 tbsp (10 g)"], ["Oil", "1 tsp"]],
    st: ["Cook the rice soft, cool it, then mash with curd and salt and fold in the cucumber and pomegranate.", "Temper mustard seeds, curry leaves and chilli in the oil and pour half over the curd rice.", "Toss the boiled chana in the rest of the tempering with coconut for the sundal."] },
  { t: "l", n: "Chicken biryani with brown rice and raita", ok: ["non"], pl: [25, 40, 35], m: 50, photo: "biryani",
    g: { chicken: 120, brownRice: 55, onion: 60, tomato: 30, herbs: 10, garlic: 5, ginger: 5, curd: 125, cucumber: 20, oil: 10 },
    i: [["Chicken, skinless", "120 g"], ["Brown basmati rice", "55 g dry"], ["Onion, tomato, mint and coriander", "1 cup (100 g)"], ["Curd (for marinade) and biryani masala", "3 tbsp, 1 tbsp"], ["Cucumber raita", "100 g"], ["Oil or ghee", "2 tsp"]],
    st: ["Marinate the chicken in curd and biryani masala for 20 minutes.", "Brown the onion in the oil, add the chicken, tomato and herbs and cook 10 minutes.", "Add the soaked rice and 1.5 times its volume of water, cover tightly and cook on low heat until the rice is done. Serve with raita."] },
  { t: "l", n: "Egg curry with brown rice", ok: ["egg", "non"], pl: [30, 35, 35], m: 30, photo: "egg-curry",
    g: { egg: 100, eggWhite: 66, onion: 60, tomato: 50, garlic: 5, brownRice: 50, cucumber: 100, oil: 10 },
    i: [["Eggs, boiled", "2 whole + 2 whites"], ["Onion, tomato, ginger-garlic", "1 cup (115 g)"], ["Turmeric, chilli, coriander, garam masala", "1 tbsp"], ["Brown rice", "50 g dry"], ["Cucumber salad", "1 cup (100 g)"], ["Oil", "2 tsp"]],
    st: ["Cook onion and ginger-garlic in the oil until golden, add tomato and spices and cook to a thick gravy.", "Add a cup of water, simmer 5 minutes and add the halved eggs.", "Serve with brown rice and salad."] },
  { t: "l", n: "Dal bhat with vegetable tarkari", ok: ["veg", "egg", "non", "vegan"], pl: [40, 35, 25], m: 35, photo: "dal-rice",
    g: { masoorDal: 50, rice: 60, cauliflower: 60, beans: 50, peas: 40, garlic: 5, oil: 10 },
    i: [["Masoor dal", "50 g"], ["Rice", "60 g dry"], ["Cauliflower, beans and peas", "1.5 cups (150 g)"], ["Cumin, turmeric, garlic", "to taste"], ["Oil", "2 tsp"]],
    st: ["Cook the dal with turmeric until soft and temper with cumin and garlic.", "Cook the rice.", "Sauté the vegetables with cumin and turmeric until just tender for the tarkari."] },
  { t: "d", n: "Tandoori chicken with phulkas and salad", ok: ["non"], pl: [35, 30, 35], m: 40, photo: "tandoori-chicken",
    g: { chicken: 150, curd: 50, garlic: 5, ginger: 5, atta: 50, onion: 40, cucumber: 60, tomato: 50, herbs: 10 },
    i: [["Chicken legs, skinless", "150 g without bone"], ["Curd and tandoori masala", "50 g, 1 tbsp"], ["Lemon, ginger-garlic", "for marinade"], ["Whole-wheat atta", "50 g (2 phulkas)"], ["Onion, cucumber and tomato salad", "1.5 cups (150 g)"], ["Mint chutney", "2 tbsp"]],
    st: ["Slash the chicken and marinate in curd, lemon, ginger-garlic and tandoori masala for 20 minutes.", "Bake at 220 °C or grill for 20–25 minutes, turning once. No oil needed.", "Serve with phulkas, salad and mint chutney."] },
  { t: "d", n: "Lean mutton curry with jowar roti", ok: ["non"], pl: [30, 35, 35], m: 60, photo: "mutton-curry",
    g: { mutton: 120, onion: 60, tomato: 40, garlic: 5, jowar: 50, cucumber: 100, oil: 10 },
    i: [["Lean mutton, fat trimmed", "120 g"], ["Onion, tomato, ginger-garlic", "1 cup (105 g)"], ["Curry spices", "1 tbsp"], ["Jowar flour", "50 g (2 rotis)"], ["Cucumber salad", "1 cup (100 g)"], ["Oil", "2 tsp"]],
    st: ["Brown the onion and ginger-garlic in the oil, add tomato and spices and cook to a thick masala.", "Add the mutton and water and pressure-cook for 5–6 whistles until tender.", "Make jowar rotis on a hot tawa and serve with the salad."] },
  { t: "d", n: "Vegetable sambar with foxtail millet", ok: ["veg", "egg", "non", "vegan"], pl: [45, 30, 25], m: 35, photo: "sambar",
    g: { toorDal: 40, drumstick: 40, pumpkin: 50, brinjal: 40, onion: 20, foxtailMillet: 50, oil: 5 },
    i: [["Toor dal", "40 g"], ["Drumstick, pumpkin, brinjal and onion", "1.5 cups (150 g)"], ["Sambar powder, tamarind", "1 tsp each"], ["Foxtail millet", "50 g dry"], ["Mustard seeds, curry leaves", "1 tsp"], ["Oil", "1 tsp"]],
    st: ["Pressure-cook the dal until soft.", "Simmer the vegetables with tamarind and sambar powder, add the dal and boil 5 minutes, then temper with mustard seeds and curry leaves.", "Cook the millet with 2.5 times its volume of water like rice and serve with the sambar."] },
  { t: "d", n: "Tomato rasam with moong dal rice and poriyal", ok: ["veg", "egg", "non", "vegan"], pl: [40, 35, 25], m: 30, photo: "rasam",
    g: { moongDal: 40, rice: 40, tomato: 80, beans: 100, coconut: 10, oil: 10 },
    i: [["Moong dal", "40 g"], ["Rice", "40 g dry"], ["Tomato, tamarind, rasam powder", "2 tomatoes (80 g)"], ["Beans or cabbage", "1 cup (100 g)"], ["Grated coconut", "1 tbsp (10 g)"], ["Oil", "2 tsp"]],
    st: ["Cook the moong dal and rice together until soft.", "Boil tomato, tamarind and rasam powder in 2 cups of water for 10 minutes and temper with mustard and cumin.", "Stir-fry the beans with mustard seeds and finish with coconut for the poriyal."] },
  { t: "d", n: "Moong dal with jowar bhakri and lauki sabzi", ok: ["veg", "egg", "non", "vegan", "jain"], pl: [45, 30, 25], m: 30, photo: "dal-tadka",
    g: { moongDal: 50, jowar: 60, bottleGourd: 150, tomato: 40, oil: 10 },
    i: [["Yellow moong dal", "50 g"], ["Jowar flour", "60 g (2 bhakris)"], ["Bottle gourd (lauki), cubed", "1.5 cups (150 g)"], ["Tomato, cumin, hing, green chilli", "1 tomato (40 g)"], ["Oil", "2 tsp"]],
    st: ["Pressure-cook the moong dal with turmeric until soft and temper with cumin and hing in 1 tsp oil.", "Cook the lauki with tomato, chilli and a pinch of turmeric in the rest of the oil until tender.", "Knead jowar flour with warm water, pat out bhakris by hand and cook on a hot tawa."] },
  { t: "s", n: "Banana oats smoothie", ok: ["veg", "egg", "non", "jain"], pl: [45, 30, 25], m: 5, photo: "smoothie",
    g: { milk: 150, banana: 80, oats: 15, flaxSeeds: 5 },
    i: [["Toned milk", "150 ml"], ["Banana", "1 small"], ["Rolled oats", "15 g"], ["Flax seeds", "1 tsp (5 g)"], ["Cinnamon or cardamom", "a pinch"]],
    st: ["Blend everything until smooth. The banana sweetens it, so no sugar is needed.", "Drink straight away."] },
  { t: "s", n: "Masala chaas with roasted makhana", ok: ["veg", "egg", "non", "jain"], pl: [0, 50, 50], m: 10, photo: "buttermilk",
    g: { curd: 100, makhana: 25, roastedChana: 15, ghee: 5 },
    i: [["Curd, whisked with 1 cup water", "100 g"], ["Roasted cumin, black salt, coriander", "to taste"], ["Makhana (fox nuts)", "25 g"], ["Roasted chana", "15 g"], ["Ghee", "1 tsp"]],
    st: ["Whisk the curd with water, roasted cumin, black salt and coriander.", "Roast the makhana in the ghee on low heat for 5 minutes until crisp, then toss with the chana and a pinch of salt."] },
  { t: "s", n: "Kala chana chaat", ok: ["veg", "egg", "non", "vegan"], pl: [40, 0, 60], m: 10, photo: "u-chaat",
    g: { kalaChana: 40, onion: 20, tomato: 20, cucumber: 20 },
    i: [["Kala chana, soaked and boiled", "40 g dry"], ["Onion, tomato and cucumber, chopped", "0.5 cup (60 g)"], ["Lemon, chaat masala, green chilli, coriander", "to taste"]],
    st: ["Toss the boiled chana with the vegetables.", "Season with lemon, chaat masala, chilli and coriander and eat fresh."] },

  // World recipes: simple, high-protein dishes from other cuisines, made with ingredients Indian shops stock.
  { t: "b", w: true, n: "Apple cinnamon porridge with walnuts", ok: ["veg", "egg", "non", "jain"], pl: [25, 45, 30], m: 10, photo: "oatmeal",
    g: { oats: 50, milk: 200, apple: 75, walnuts: 10 },
    i: [["Rolled oats", "50 g"], ["Toned milk", "200 ml"], ["Apple, chopped", "half"], ["Walnuts", "10 g"], ["Cinnamon", "a pinch"]],
    st: ["Simmer the oats in the milk for 4–5 minutes, stirring.", "Stir in the apple and cinnamon and cook 1 minute more. The apple sweetens it, so no sugar is needed.", "Top with the walnuts."] },
  { t: "b", w: true, n: "Shakshuka with wholewheat toast", ok: ["egg", "non"], pl: [45, 25, 30], m: 25, photo: "shakshuka",
    g: { egg: 150, onion: 50, capsicum: 50, tomato: 100, garlic: 5, bread: 60, oil: 10 },
    i: [["Eggs", "3"], ["Onion, capsicum and tomato, chopped", "1.5 cups (200 g)"], ["Garlic, cumin, chilli powder", "to taste"], ["Wholewheat bread", "2 slices"], ["Oil", "2 tsp"]],
    st: ["Soften the onion and capsicum in oil for 5 minutes.", "Add garlic, spices and tomato and simmer to a thick sauce, about 8 minutes.", "Make three wells, crack in the eggs, cover and cook 5–6 minutes until the whites set.", "Serve straight from the pan with toast."] },
  { t: "b", w: true, n: "Peanut butter overnight oats", ok: ["veg", "egg", "non", "vegan", "jain"], pl: [40, 40, 20], m: 5, photo: "overnight-oats",
    g: { oats: 50, soyMilk: 200, peanutButter: 16, banana: 80, chiaSeeds: 5 },
    i: [["Rolled oats", "50 g"], ["Soy milk or milk", "200 ml"], ["Peanut butter", "1 tbsp (16 g)"], ["Banana", "1 small"], ["Chia seeds", "1 tsp (5 g)"]],
    st: ["Stir the oats, milk, chia seeds and peanut butter together in a jar.", "Cover and keep in the fridge overnight.", "Top with sliced banana in the morning."] },
  { t: "b", w: true, n: "Mushroom and spinach omelette", ok: ["egg", "non"], pl: [45, 20, 35], m: 10, photo: "veg-omelette",
    g: { egg: 150, mushroom: 40, spinach: 30, tomato: 30, bread: 30, oil: 5 },
    i: [["Eggs", "3"], ["Mushroom, spinach and tomato, chopped", "1 cup (100 g)"], ["Wholewheat toast", "1 slice"], ["Salt and pepper", "to taste"], ["Oil", "1 tsp"]],
    st: ["Sauté the mushroom and spinach for 3 minutes.", "Pour in the beaten eggs and cook on low heat until just set.", "Fold and serve with toast and tomato."] },
  { t: "l", w: true, n: "Chicken burrito bowl", ok: ["non"], pl: [40, 30, 30], m: 25, photo: "burrito-bowl",
    g: { chickenBreast: 120, brownRice: 50, rajma: 35, corn: 40, tomato: 50, onion: 25, lettuce: 60, oil: 10 },
    i: [["Chicken breast", "120 g"], ["Brown rice", "50 g dry"], ["Rajma or black beans, cooked", "0.5 cup (90 g)"], ["Sweet corn", "0.25 cup (40 g)"], ["Tomato and onion salsa", "0.5 cup (75 g)"], ["Lettuce or cabbage, shredded", "1 cup (60 g)"], ["Lemon, cumin, chilli powder", "to taste"], ["Oil", "2 tsp"]],
    st: ["Rub the chicken with cumin, chilli and lemon, then pan-grill 5–6 minutes a side and slice.", "Warm the beans and corn with a pinch of cumin.", "Fill a bowl with rice, beans, corn, lettuce and salsa, and top with the chicken."] },
  { t: "l", w: true, n: "Greek salad with chickpeas", ok: ["veg", "egg", "non"], pl: [55, 15, 30], m: 10, photo: "greek-salad",
    g: { chickpeas: 65, cucumber: 100, tomato: 80, onion: 30, capsicum: 40, feta: 40, olives: 20, oil: 5, pita: 40 },
    i: [["Boiled chickpeas", "1 cup (160 g)"], ["Cucumber, tomato, onion and capsicum", "2 cups (250 g)"], ["Feta or paneer, cubed", "40 g"], ["Black olives", "6"], ["Olive oil", "1 tsp"], ["Lemon juice and oregano", "to taste"], ["Wholewheat pita or a phulka", "1 small (40 g)"]],
    st: ["Chop the vegetables into large chunks.", "Toss with the chickpeas, olives, olive oil, lemon, salt and oregano.", "Top with the feta and serve with the pita."] },
  { t: "l", w: true, n: "Teriyaki tofu rice bowl", ok: ["veg", "egg", "non", "vegan"], pl: [40, 30, 30], m: 20, photo: "teriyaki-tofu",
    g: { tofu: 150, brownRice: 50, broccoli: 60, carrot: 50, corn: 40, soySauce: 15, jaggery: 10, garlic: 3, ginger: 3, sesame: 3, oil: 5 },
    i: [["Firm tofu", "150 g"], ["Brown rice", "50 g dry"], ["Broccoli, carrot and corn", "1.5 cups (150 g)"], ["Soy sauce", "1 tbsp"], ["Jaggery, ginger, garlic", "2 tsp jaggery"], ["Sesame seeds", "1 tsp"], ["Oil", "1 tsp"]],
    st: ["Press the tofu dry, cube it and pan-fry until golden.", "Simmer soy sauce, jaggery, ginger and garlic for 1 minute and toss the tofu in it.", "Steam the vegetables and serve over rice with sesame seeds."] },
  { t: "l", w: true, n: "Baked falafel hummus wrap", ok: ["veg", "egg", "non", "vegan"], pl: [40, 35, 25], m: 45, photo: "falafel-wrap",
    g: { chickpeas: 60, onion: 30, garlic: 5, herbs: 10, tortilla: 80, hummus: 30, lettuce: 30, tomato: 40, cucumber: 40, oil: 5 },
    i: [["Chickpeas, soaked overnight", "60 g dry"], ["Onion, garlic, coriander, cumin", "0.5 cup (45 g)"], ["Wholewheat roti or tortilla", "2 (80 g)"], ["Hummus", "2 tbsp (30 g)"], ["Lettuce, tomato and cucumber", "1 cup (110 g)"], ["Oil", "1 tsp"]],
    st: ["Blend the soaked chickpeas with onion, garlic, coriander and cumin into a coarse mix.", "Shape small patties, brush with oil and bake at 200 °C for 25 minutes, turning once.", "Spread hummus on the rotis, add salad and falafel, and roll up."] },
  { t: "l", w: true, n: "Egg fried rice with vegetables", ok: ["egg", "non"], pl: [40, 35, 25], m: 15, photo: "fried-rice",
    g: { rice: 65, egg: 100, carrot: 40, beans: 40, peas: 40, onion: 20, soySauce: 10, garlic: 5, oil: 10 },
    i: [["Cooked rice, ideally a day old", "1.25 cups (200 g)"], ["Eggs", "2"], ["Carrot, beans, peas and spring onion", "1.5 cups (140 g)"], ["Soy sauce, garlic, pepper", "2 tsp soy sauce"], ["Oil", "2 tsp"]],
    st: ["Scramble the eggs in a hot pan and set aside.", "Stir-fry the garlic and vegetables on high heat for 3 minutes.", "Add the rice and soy sauce, toss well, then fold the eggs back in."] },
  { t: "l", w: true, n: "Black bean and corn quesadilla", ok: ["veg", "egg", "non"], pl: [35, 35, 30], m: 15, photo: "quesadilla",
    g: { tortilla: 80, rajma: 35, corn: 40, onion: 30, capsicum: 40, cheese: 30, tomato: 30 },
    i: [["Wholewheat tortilla or roti", "2 (80 g)"], ["Rajma or black beans, cooked and mashed", "0.5 cup (90 g)"], ["Sweet corn", "0.25 cup (40 g)"], ["Onion and capsicum, chopped", "0.5 cup (70 g)"], ["Grated cheese", "30 g"], ["Tomato salsa", "2 tbsp"]],
    st: ["Mix the beans, corn, onion and capsicum with salt and cumin.", "Spread over one tortilla, add cheese and cover with the other.", "Toast on a tawa 2–3 minutes a side until crisp, then cut into wedges and serve with salsa."] },
  { t: "d", w: true, n: "Spinach pesto pasta with paneer", ok: ["veg", "egg", "non"], pl: [35, 35, 30], m: 20, photo: "pesto-pasta",
    g: { pasta: 70, spinach: 40, herbs: 10, garlic: 3, peanuts: 10, paneer: 80, tomato: 75, oil: 5 },
    i: [["Wholewheat penne", "70 g dry"], ["Spinach and basil", "2 cups (50 g)"], ["Garlic and lemon", "1 clove, ½ lemon"], ["Peanuts or almonds", "1 tbsp (10 g)"], ["Paneer, cubed", "80 g"], ["Cherry tomatoes", "0.5 cup (75 g)"], ["Olive oil", "1 tsp"]],
    st: ["Boil the pasta in salted water and keep a little of the water.", "Blend spinach, basil, garlic, nuts, lemon and oil into a pesto.", "Toss the pasta with the pesto, a splash of pasta water, the seared paneer and tomatoes."] },
  { t: "d", w: true, n: "Thai green curry with tofu and vegetables", ok: ["veg", "egg", "non", "vegan"], pl: [50, 30, 20], m: 35, photo: "green-curry",
    g: { curryPaste: 22, coconutMilkLight: 150, tofu: 100, mushroom: 40, beans: 40, capsicum: 40, zucchini: 30, rice: 50, oil: 5 },
    i: [["Vegetarian green curry paste", "1.5 tbsp"], ["Light coconut milk", "150 ml"], ["Firm tofu", "100 g"], ["Mushroom, beans, capsicum and zucchini", "1.5 cups (150 g)"], ["Rice", "50 g dry"], ["Oil", "1 tsp"], ["Basil and lime", "to finish"]],
    st: ["Fry the curry paste in the oil for 1 minute.", "Add the coconut milk and vegetables and simmer 8 minutes.", "Add the tofu for the last 3 minutes, finish with basil and lime and serve with rice."] },
  { t: "d", w: true, n: "Chicken and broccoli stir-fry", ok: ["non"], pl: [45, 25, 30], m: 20, photo: "chicken-stirfry",
    g: { chickenBreast: 130, broccoli: 100, capsicum: 60, onion: 40, garlic: 5, ginger: 5, soySauce: 15, brownRice: 45, oil: 10 },
    i: [["Chicken breast, sliced", "130 g"], ["Broccoli, capsicum and onion", "2 cups (200 g)"], ["Garlic, ginger, soy sauce", "1 tbsp soy sauce"], ["Brown rice or noodles", "45 g dry"], ["Oil", "2 tsp"]],
    st: ["Sear the chicken on high heat until browned and cooked through.", "Stir-fry the vegetables with garlic and ginger for 3 minutes.", "Return the chicken, add soy sauce and toss; serve over rice or noodles."] },
  { t: "d", w: true, n: "Lemon grilled fish with vegetables", ok: ["non"], pl: [50, 20, 30], m: 25, photo: "lemon-fish",
    g: { fish: 150, zucchini: 70, capsicum: 60, broccoli: 70, sweetPotato: 120, garlic: 5, oil: 10 },
    i: [["Fish fillet (basa, seer or rohu)", "150 g"], ["Lemon, garlic, pepper", "for marinade"], ["Zucchini, capsicum and broccoli", "2 cups (200 g)"], ["Sweet potato or baby potatoes", "120 g"], ["Olive oil", "2 tsp"]],
    st: ["Marinate the fish in lemon, garlic, pepper and salt for 10 minutes.", "Roast the potatoes and vegetables at 200 °C for 20 minutes.", "Grill the fish 3–4 minutes a side and serve with the vegetables."] },
  { t: "d", w: true, n: "Bean minestrone soup", ok: ["veg", "egg", "non", "vegan"], pl: [55, 25, 20], m: 40, photo: "minestrone",
    g: { rajma: 50, carrot: 50, beans: 50, zucchini: 50, tomato: 100, pasta: 30, onion: 40, garlic: 5, oil: 10 },
    i: [["Rajma or white beans, cooked", "0.75 cup (135 g)"], ["Carrot, beans, zucchini and tomato", "2 cups (250 g)"], ["Small wholewheat pasta or broken wheat", "30 g dry"], ["Onion, garlic, oregano", "to taste"], ["Olive oil", "2 tsp"]],
    st: ["Soften the onion and garlic in olive oil.", "Add the vegetables, tomato and 3 cups of water and simmer 15 minutes.", "Add the beans and pasta and cook 10 minutes more; season with oregano and pepper."] },
  { t: "s", w: true, n: "Greek yogurt berry parfait", ok: ["veg", "egg", "non"], pl: [45, 0, 55], m: 5, photo: "parfait",
    g: { greekYogurt: 150, berries: 75, oats: 10, honey: 7 },
    i: [["Greek yogurt or hung curd", "150 g"], ["Strawberries or seasonal fruit", "0.5 cup (75 g)"], ["Oats", "2 tbsp (10 g)"], ["Honey", "1 tsp"]],
    st: ["Layer yogurt, fruit and oats in a glass.", "Drizzle with honey and eat straight away."] },
];

export const LIB: Recipe[] = DATA.map((r) => {
  const { k, p, c, f } = nutritionOf(r.g);
  return { ...r, k, p, c, f };
});

/**
 * Protein sides added to main meals when scaled recipes fall short of the
 * day's protein target. Nutrition is per portion (IFCT / USDA, rounded).
 * Calories stay the same: the main dish shrinks to make room.
 */
interface Booster {
  pref: string; // matches a protein chip value in OPTS.prot
  item: string;
  qty: string;
  /** Worked out from `g`, like the recipes. */
  kcal: number; p: number; c: number; f: number;
  g: Grams;
  ok: Diet[];
  avoid?: Allergen; // matches an "avoid" chip value
  slots: MealType[];
  step: string;
}

const BOOSTER_DATA: Omit<Booster, "kcal" | "p" | "c" | "f">[] = [
  { pref: "curd", item: "Low-fat Greek yogurt or hung curd (protein side)", qty: "150 g", g: { greekYogurt: 150 },
    ok: ["veg", "egg", "non", "jain"], avoid: "dairy", slots: ["b", "l", "d"], step: "Serve with a bowl of low-fat Greek yogurt or hung curd." },
  { pref: "soya", item: "Soya chunks, soaked and squeezed (protein side)", qty: "30 g dry", g: { soyaChunks: 30 },
    ok: ["veg", "egg", "non", "vegan", "jain"], avoid: "soy", slots: ["l", "d"], step: "Boil the soya chunks 5 minutes, squeeze dry and toss them into the curry or sabzi." },
  { pref: "tofu", item: "Firm tofu (protein side)", qty: "100 g", g: { tofu: 100 },
    ok: ["veg", "egg", "non", "vegan", "jain"], avoid: "soy", slots: ["b", "l", "d"], step: "Pan-sear tofu cubes with a pinch of salt and pepper and serve alongside." },
  { pref: "eggs", item: "Boiled egg whites (protein side)", qty: "3", g: { eggWhite: 99 },
    ok: ["egg", "non"], slots: ["b", "l", "d"], step: "Boil the eggs, keep the whites and add them to the plate." },
  { pref: "chicken", item: "Grilled chicken breast (protein side)", qty: "135 g raw", g: { chickenBreast: 135 },
    ok: ["non"], slots: ["l", "d"], step: "Grill or pan-cook the chicken breast with lemon, salt and chilli." },
];

export const BOOSTERS: Booster[] = BOOSTER_DATA.map((b) => {
  const { k, p, c, f } = nutritionOf(b.g);
  return { ...b, kcal: k, p, c, f };
});
/** Most protein-side portions on one meal, and the most of a meal's calories they may take. */
const MAX_UNITS = 2;
const MAX_BOOST_SHARE = 0.4;

const typeOf = (slot: string): MealType => (/snack/i.test(slot) ? "s" : (slot[0].toLowerCase() as MealType));

/** Longest cooking time that suits each "How much cooking?" choice. */
export const COOK_LIMIT: Record<string, number> = { "15": 20, "30": 40, "45": Infinity };

/** Narrows a list by a rule, unless that would leave nothing. */
const narrow = <T,>(a: T[], keep: (x: T) => boolean) => {
  const b = a.filter(keep);
  return b.length ? b : a;
};

/** What a dish contains: meat or fish, else egg, else it is vegetarian. */
export function recipeKind(r: Pick<Recipe, "g">): "veg" | "egg" | "meat" {
  const fs = foodsIn(r.g);
  return fs.some((x) => x.diet === "meat") ? "meat" : fs.some((x) => x.diet === "egg") ? "egg" : "veg";
}

/** Recipe-list filters: by what the dish is, not by who may eat it. */
export const RECIPE_FILTERS = [
  { v: "all", l: "All" },
  { v: "veg", l: "Veg" },
  { v: "egg", l: "Egg" },
  { v: "non", l: "Non-veg" },
  { v: "vegan", l: "Vegan" },
  { v: "jain", l: "Jain" },
] as const;
export type RecipeFilter = (typeof RECIPE_FILTERS)[number]["v"];

export function matchesFilter(r: Recipe, f: RecipeFilter): boolean {
  if (f === "all") return true;
  if (f === "veg") return recipeKind(r) === "veg";
  if (f === "egg") return recipeKind(r) === "egg";
  if (f === "non") return recipeKind(r) === "meat";
  return r.ok.includes(f);
}

/** The filter the list opens on: the person's own diet where it narrows things down. */
export const defaultFilter = (diet: Diet | undefined): RecipeFilter =>
  diet === "veg" || diet === "vegan" || diet === "jain" ? diet : "all";

/** True when a recipe has none of the foods the person avoids. */
export function avoidsAll(r: Pick<Recipe, "g">, avoid: readonly string[]): boolean {
  return !foodsIn(r.g).some((x) => x.avoid?.some((a) => avoid.includes(a)));
}

/**
 * How well a recipe matches the foods the person picked: 3 points per protein,
 * 2 per grain, 1 per vegetable or fruit.
 */
export function likeScore(r: Pick<Recipe, "g">, p: Partial<Pick<Profile, "prot" | "grain" | "veg" | "fruit">>): number {
  const W = { prot: 3, grain: 2, veg: 1, fruit: 1 } as const;
  const hits = new Set<string>();
  for (const x of foodsIn(r.g)) {
    const pk = x.pick;
    if (pk && (p[pk.kind] ?? []).includes(pk.v)) hits.add(`${pk.kind}:${pk.v}`);
  }
  return [...hits].reduce((a, h) => a + W[h.split(":")[0] as keyof typeof W], 0);
}

type PoolProfile = Pick<Profile, "diet"> &
  Partial<Pick<Profile, "mix" | "cook" | "avoid" | "prot" | "grain" | "veg" | "fruit" | "goal" | "style">>;

/**
 * Recipes for this meal type and person, in this order of rules: their diet,
 * foods they avoid (never broken while any recipe is left), Indian or world,
 * cooking time, then the foods they like. For "Low calorie, high protein" and
 * the high-protein style, protein-rich dishes rank first.
 */
function pool(t: MealType, p: PoolProfile, world?: boolean): Recipe[] {
  let a = LIB.filter((r) => r.t === t && r.ok.includes(p.diet));
  if (!a.length) a = LIB.filter((r) => r.t === t && r.ok.includes("vegan"));
  a = narrow(a, (r) => avoidsAll(r, p.avoid ?? []));
  if (p.mix === "indian") a = narrow(a, (r) => !r.w);
  else if (p.mix === "world") a = narrow(a, (r) => !!r.w);
  a = narrow(a, (r) => r.m <= (COOK_LIMIT[p.cook ?? "45"] ?? Infinity));
  // The mostly-Indian mix is a preference, so it gives way to cooking time.
  if (world !== undefined) a = narrow(a, (r) => !!r.w === world);

  // Rank by the foods they like (and protein per kcal when they want more protein),
  // then keep the best ~60%, at least 3, so the week still has variety.
  const lean = p.goal === "cut" || p.style === "protein";
  const score = (r: Recipe) => likeScore(r, p) + (lean ? (r.p / r.k) * 50 : 0);
  if (!lean && !likeScoreAny(p)) return a;
  const ranked = a.map((r, i) => ({ r, s: score(r), i })).sort((x, y) => y.s - x.s || x.i - y.i);
  const keep = Math.min(a.length, Math.max(3, Math.ceil(a.length * 0.6)));
  const top = new Set(ranked.slice(0, keep).map((x) => x.r));
  // Every protein and grain they ticked gets a place: protein picks score higher,
  // so without this a ticked grain such as oats could be ranked out for good.
  for (const kind of ["prot", "grain"] as const) {
    for (const v of p[kind] ?? []) {
      const has = (r: Recipe) => foodsIn(r.g).some((x) => x.pick?.kind === kind && x.pick.v === v);
      if ([...top].some(has)) continue;
      const best = ranked.find((x) => has(x.r));
      if (best) top.add(best.r);
    }
  }
  return a.filter((r) => top.has(r)); // library order, so days rotate predictably
}

const likeScoreAny = (p: PoolProfile) => [p.prot, p.grain, p.veg, p.fruit].some((x) => x?.length);

/** "Indian and world" is mostly Indian: one meal slot in four is a world dish. */
const worldSlot = (p: PoolProfile, dayN: number, i: number): boolean | undefined =>
  (p.mix ?? "both") === "both" ? (dayN + i) % 4 === 0 : undefined;

export const recipeId = (r: Pick<Recipe, "n">) => r.n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function recipeById(id: string): Recipe | undefined {
  return LIB.find((r) => recipeId(r) === id);
}

export const MEAL_TYPE_NAME: Record<MealType, string> = { b: "Breakfast", l: "Lunch", d: "Dinner", s: "Snack" };

/** A built-in recipe as a meal at its listed portion. */
export function recipeMeal(r: Recipe): Meal {
  return fromRecipe(r, r.k, MEAL_TYPE_NAME[r.t]);
}

/** A built-in recipe scaled to this person's calories for that meal (listed portion if their day has no such meal). */
export function recipeForPerson(r: Recipe, p: Pick<Profile, "meals">, t: Pick<Targets, "kcal">): Meal {
  const slot = MEAL_SPLIT[p.meals].find(([s]) => typeOf(s) === r.t);
  return slot ? fromRecipe(r, t.kcal * slot[1], slot[0]) : recipeMeal(r);
}

/** Protein sides this person can eat, the ones they picked first. */
export function boostersFor(p: Pick<Profile, "diet" | "avoid" | "prot">): Booster[] {
  return BOOSTERS.filter((b) => b.ok.includes(p.diet) && !(b.avoid && p.avoid.includes(b.avoid)))
    .sort((a, b) => Number(p.prot.includes(b.pref)) - Number(p.prot.includes(a.pref)));
}

function fromRecipe(r: Recipe, kcalGoal: number, slot: string, b?: Booster, units = 0): Meal {
  const side = b && units > 0 ? units * b.kcal : 0;
  const f = (kcalGoal - side) / r.k;
  const ing = r.i.map(([item, qty]) => ({ item, qty: scaleQty(qty, f) }));
  const steps = [...r.st];
  let { p, c, f: fat } = { p: r.p * f, c: r.c * f, f: r.f * f };
  if (b && units > 0) {
    ing.push({ item: b.item, qty: scaleQty(b.qty, units) });
    steps.push(b.step);
    p += b.p * units; c += b.c * units; fat += b.f * units;
  }
  return {
    slot,
    name: r.n,
    kcal: Math.round(kcalGoal),
    protein: Math.round(p),
    carbs: Math.round(c),
    fat: Math.round(fat),
    plate: { veg: r.pl[0], grain: r.pl[1], protein: r.pl[2] },
    timeMin: r.m,
    ingredients: ing,
    steps,
    photo: r.photo,
    scale: Math.round(f * 10) / 10,
  };
}

/**
 * Builds the meal, adding half-portions of a protein side until it reaches
 * `needProtein`, within MAX_UNITS and MAX_BOOST_SHARE of the meal's calories.
 */
function boosted(r: Recipe, kcalGoal: number, slot: string, needProtein: number, options: Booster[], pick: number): Meal {
  const base = fromRecipe(r, kcalGoal, slot);
  const t = typeOf(slot);
  const fits = options.filter((b) => b.slots.includes(t));
  if (t === "s" || !fits.length || base.protein >= needProtein) return base;
  const b = fits[pick % fits.length];
  let best = base;
  for (let u = 0.5; u <= MAX_UNITS; u += 0.5) {
    if (u * b.kcal > kcalGoal * MAX_BOOST_SHARE) break;
    best = fromRecipe(r, kcalGoal, slot, b, u);
    if (best.protein >= needProtein) break;
  }
  return best;
}

/** No extra protein for kidney conditions: that needs a doctor's advice. */
const canBoost = (p: Profile) => !(p.health ?? []).includes("kidney");

export function libraryPlan(p: Profile, t: Targets, dayN: number): DayPlan {
  const slots = MEAL_SPLIT[p.meals].map(([slot, share], i) => {
    const world = worldSlot(p, dayN, i);
    const a = pool(typeOf(slot), p, world);
    // World slots come every 4th step, so count world and Indian slots separately:
    // each list then rotates through all of its dishes.
    const step = dayN + i, worlds = Math.floor(step / 4);
    const n = world === undefined ? step : world ? worlds : step - worlds;
    return { slot, kcal: t.kcal * share, r: a[n % a.length] };
  });
  let meals = slots.map((s) => fromRecipe(s.r, s.kcal, s.slot));
  const gap = t.protein - meals.reduce((a, m) => a + m.protein, 0);
  const options = boostersFor(p);

  if (gap > 0 && canBoost(p) && options.length) {
    // Share the shortfall across main meals by their calories.
    const mainKcal = slots.reduce((a, s) => a + (typeOf(s.slot) === "s" ? 0 : s.kcal), 0);
    let j = 0;
    meals = slots.map((s, i) =>
      typeOf(s.slot) === "s"
        ? meals[i]
        : boosted(s.r, s.kcal, s.slot, meals[i].protein + (gap * s.kcal) / mainKcal, options, dayN + j++),
    );
  }

  return {
    src: "lib",
    tip: "Built-in recipes, with quantities scaled to your calories." +
      (meals.some((m) => m.ingredients.some((x) => x.item.endsWith("(protein side)")))
        ? " Protein sides are added to help you reach your protein target."
        : ""),
    meals,
  };
}

/** Next built-in recipe for this slot that isn't already on today's plan, kept near the same protein. */
export function librarySwap(p: Profile, current: Meal, dayMeals: Meal[]): Meal {
  const a = pool(typeOf(current.slot), p);
  const j = a.findIndex((r) => r.n === current.name);
  const taken = new Set(dayMeals.map((m) => m.name));
  const options = canBoost(p) ? boostersFor(p) : [];
  for (let k = 1; k <= a.length; k++) {
    const r = a[(j + k + a.length) % a.length];
    if (!taken.has(r.n) || k === a.length) return boosted(r, current.kcal, current.slot, current.protein, options, k);
  }
  return current;
}
