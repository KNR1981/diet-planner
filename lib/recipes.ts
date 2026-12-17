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
  k: number; p: number; c: number; f: number;
  pl: [veg: number, grain: number, protein: number];
  m: number;
  i: [item: string, qty: string][];
  st: string[];
  photo: string | null;
}

/** Built-in recipes, used when the AI isn't available. Ported from prototype.html. */
export const LIB: Recipe[] = [
  { t: "b", n: "Moong dal chilla with mint curd", ok: ["veg", "egg", "non", "jain"], k: 380, p: 22, c: 44, f: 12, pl: [45, 25, 30], m: 20, photo: "moong-chilla",
    i: [["Yellow moong dal, soaked 4 h", "80 g"], ["Chopped spinach and cabbage", "1 cup"], ["Green chilli, cumin seeds", "to taste"], ["Thick curd", "100 g"], ["Mint leaves", "a handful"], ["Oil", "1 tsp"]],
    st: ["Grind the soaked dal with chilli and cumin into a pourable batter.", "Stir in spinach and cabbage, add salt.", "Spread thin on a hot tawa with a few drops of oil and cook 2 minutes a side.", "Blend curd with mint for the dip."] },
  { t: "b", n: "Ragi dosa with sambar", ok: ["veg", "egg", "non", "vegan"], k: 360, p: 14, c: 58, f: 8, pl: [40, 40, 20], m: 25, photo: "ragi-dosa",
    i: [["Ragi flour", "50 g"], ["Rice flour", "20 g"], ["Toor dal (for sambar)", "30 g"], ["Mixed vegetables: drumstick, carrot, tomato", "1 cup"], ["Sambar powder, tamarind", "1 tsp each"], ["Oil", "1 tsp"]],
    st: ["Mix ragi and rice flour with water and salt into a thin batter; rest 10 minutes.", "Pressure-cook dal with vegetables, then simmer with tamarind and sambar powder.", "Pour thin dosas on a hot tawa and serve with sambar."] },
  { t: "b", n: "Masala egg bhurji with multigrain toast", ok: ["egg", "non"], k: 400, p: 26, c: 32, f: 18, pl: [35, 30, 35], m: 15, photo: "egg-bhurji",
    i: [["Eggs", "3"], ["Onion, tomato, capsicum, chopped", "1 cup"], ["Multigrain bread", "2 slices"], ["Turmeric, chilli, coriander", "to taste"], ["Oil", "1 tsp"]],
    st: ["Sauté onion, capsicum and tomato in oil with spices.", "Add beaten eggs and scramble on low heat until just set.", "Serve with toasted bread."] },
  { t: "b", n: "Vegetable oats upma", ok: ["veg", "egg", "non", "vegan"], k: 340, p: 12, c: 52, f: 10, pl: [45, 40, 15], m: 15, photo: "upma",
    i: [["Rolled oats", "60 g"], ["Peas, carrot, beans, chopped", "1 cup"], ["Mustard seeds, curry leaves, chilli", "1 tsp"], ["Roasted peanuts", "1 tbsp"], ["Oil", "1 tsp"]],
    st: ["Dry-roast oats for 2 minutes and set aside.", "Temper mustard seeds and curry leaves, then cook the vegetables until tender.", "Add oats and hot water, stir until soft, and top with peanuts."] },
  { t: "l", n: "Dal tadka, phulkas and sabzi", ok: ["veg", "egg", "non", "vegan", "jain"], k: 520, p: 22, c: 78, f: 13, pl: [45, 30, 25], m: 30, photo: "dal-tadka",
    i: [["Toor or moong dal", "60 g"], ["Whole-wheat atta", "60 g (2 phulkas)"], ["Seasonal sabzi: beans or bottle gourd", "1.5 cups"], ["Cumin, hing, tomato", "for tadka"], ["Oil or ghee", "2 tsp"]],
    st: ["Pressure-cook the dal with turmeric until soft.", "Make a tadka of cumin, hing and tomato and pour over the dal.", "Cook the sabzi with light spices; roll and puff the phulkas."] },
  { t: "l", n: "Rajma with brown rice and kachumber", ok: ["veg", "egg", "non", "vegan"], k: 560, p: 22, c: 86, f: 12, pl: [40, 35, 25], m: 40, photo: "rajma-rice",
    i: [["Rajma, soaked overnight", "70 g dry"], ["Brown rice", "60 g dry"], ["Onion, tomato, ginger-garlic", "1 cup"], ["Cucumber, onion, tomato, lemon", "1 cup salad"], ["Oil", "2 tsp"]],
    st: ["Pressure-cook rajma until very soft.", "Cook a masala of onion, tomato and ginger-garlic, add rajma and simmer 10 minutes.", "Serve with brown rice and a lemony kachumber salad."] },
  { t: "l", n: "Paneer tikka millet bowl", ok: ["veg", "egg", "non", "jain"], k: 580, p: 34, c: 52, f: 24, pl: [45, 25, 30], m: 30, photo: "paneer-tikka",
    i: [["Paneer", "120 g"], ["Hung curd, tikka spices", "3 tbsp"], ["Foxtail millet", "50 g dry"], ["Capsicum, tomato, cucumber", "1.5 cups"], ["Mint chutney", "2 tbsp"]],
    st: ["Marinate paneer and capsicum in spiced curd for 15 minutes.", "Grill or pan-roast until charred at the edges.", "Serve over cooked millet with salad and mint chutney."] },
  { t: "l", n: "Chicken curry with jowar rotis and salad", ok: ["non"], k: 600, p: 42, c: 54, f: 22, pl: [40, 30, 30], m: 40, photo: "chicken-curry",
    i: [["Chicken, skinless", "150 g"], ["Jowar flour", "60 g (2 rotis)"], ["Onion, tomato, ginger-garlic", "1 cup"], ["Curry spices", "1 tbsp"], ["Cucumber-carrot salad", "1 cup"], ["Oil", "2 tsp"]],
    st: ["Brown onion and ginger-garlic, add tomato and spices, cook to a thick masala.", "Add chicken and simmer covered for 20 minutes.", "Make jowar rotis on a hot tawa and serve with salad."] },
  { t: "s", n: "Roasted chana and an apple", ok: ["veg", "egg", "non", "vegan", "jain"], k: 200, p: 9, c: 34, f: 4, pl: [50, 0, 50], m: 2, photo: "fruit-bowl",
    i: [["Roasted chana", "30 g"], ["Apple", "1 medium"]],
    st: ["Pack the chana; slice the apple.", "Eat slowly with a glass of water."] },
  { t: "s", n: "Sprouts chaat", ok: ["veg", "egg", "non", "vegan"], k: 180, p: 11, c: 26, f: 3, pl: [50, 0, 50], m: 10, photo: "sprouts-chaat",
    i: [["Moong sprouts, steamed", "1 cup"], ["Onion, tomato, cucumber, chopped", "0.5 cup"], ["Lemon, chaat masala, coriander", "to taste"]],
    st: ["Steam sprouts for 5 minutes and let them cool.", "Toss with the vegetables, lemon and chaat masala."] },
  { t: "s", n: "Greek yogurt with banana and seeds", ok: ["veg", "egg", "non", "jain"], k: 210, p: 14, c: 28, f: 5, pl: [45, 0, 55], m: 3, photo: "greek-yogurt",
    i: [["Greek yogurt or hung curd", "150 g"], ["Banana", "1 small"], ["Flax or pumpkin seeds", "1 tbsp"]],
    st: ["Slice the banana over the yogurt.", "Top with the seeds."] },
  { t: "d", n: "Palak paneer with jowar rotis", ok: ["veg", "egg", "non"], k: 500, p: 28, c: 46, f: 22, pl: [50, 25, 25], m: 30, photo: "palak-paneer",
    i: [["Spinach", "250 g"], ["Paneer", "100 g"], ["Onion, tomato, garlic", "0.5 cup"], ["Jowar flour", "50 g (2 small rotis)"], ["Oil", "2 tsp"]],
    st: ["Blanch spinach for 2 minutes and blend smooth.", "Cook onion, garlic and tomato, add the spinach purée and simmer.", "Add paneer cubes for the last 3 minutes; serve with jowar rotis."] },
  { t: "d", n: "Grilled fish, sautéed veg and millet", ok: ["non"], k: 480, p: 38, c: 40, f: 16, pl: [45, 25, 30], m: 30, photo: "grilled-fish",
    i: [["Fish fillet (rohu, basa or seer)", "150 g"], ["Lemon, turmeric, chilli, garlic", "for marinade"], ["Broccoli, beans, carrot", "1.5 cups"], ["Little millet", "40 g dry"], ["Oil", "2 tsp"]],
    st: ["Marinate the fish for 10 minutes and pan-grill 3–4 minutes a side.", "Sauté the vegetables with garlic and pepper.", "Serve with cooked millet."] },
  { t: "d", n: "Tofu and veg stir-fry with quinoa", ok: ["veg", "egg", "non", "vegan"], k: 460, p: 26, c: 50, f: 16, pl: [50, 25, 25], m: 25, photo: "tofu-stirfry",
    i: [["Firm tofu", "150 g"], ["Capsicum, broccoli, mushroom", "1.5 cups"], ["Quinoa", "45 g dry"], ["Soy sauce, garlic, ginger", "1 tbsp"], ["Oil", "2 tsp"]],
    st: ["Rinse and cook the quinoa.", "Pan-fry tofu cubes until golden and set aside.", "Stir-fry the vegetables with garlic and ginger, return the tofu and toss with soy sauce."] },
  { t: "d", n: "Moong dal khichdi with curd and salad", ok: ["veg", "egg", "non", "jain"], k: 470, p: 20, c: 72, f: 11, pl: [40, 35, 25], m: 25, photo: "pongal",
    i: [["Moong dal", "40 g"], ["Brown rice or millet", "40 g"], ["Bottle gourd and beans", "1 cup"], ["Curd", "100 g"], ["Ghee", "1 tsp"]],
    st: ["Wash dal and rice and pressure-cook with vegetables, turmeric and salt.", "Temper with cumin in ghee.", "Serve with curd and a cucumber salad."] },
  // Added Dec 2026, following the ICMR-NIN Dietary Guidelines for Indians (2024): little oil, no added sugar,
  // millets and whole grains, fermented foods, and enough protein. Nutrition rounded from IFCT 2017 (ICMR-NIN).
  { t: "b", n: "Pesarattu with ginger chutney", ok: ["veg", "egg", "non", "vegan"], k: 390, p: 19, c: 56, f: 10, pl: [30, 35, 35], m: 25, photo: "pesarattu",
    i: [["Whole green moong, soaked overnight", "70 g dry"], ["Rice, soaked with the moong", "15 g"], ["Ginger and green chilli", "1 inch, 1"], ["Onion, finely chopped", "2 tbsp"], ["Grated coconut (for chutney)", "15 g"], ["Oil", "1 tsp"]],
    st: ["Grind the soaked moong and rice with ginger, chilli and salt into a smooth batter. No fermenting needed.", "Spread a ladle thin on a hot tawa, sprinkle onion and cook with a few drops of oil until crisp.", "Blend the coconut with a little ginger, salt and water for the chutney."] },
  { t: "b", n: "Idli with sambar and coconut chutney", ok: ["veg", "egg", "non", "vegan"], k: 385, p: 14, c: 62, f: 9, pl: [30, 45, 25], m: 20, photo: "u-idli2",
    i: [["Idli batter, fermented overnight", "3 idlis"], ["Toor dal (for sambar)", "25 g"], ["Drumstick, carrot, onion and tomato", "1 cup"], ["Sambar powder, tamarind", "1 tsp each"], ["Grated coconut (for chutney)", "15 g"], ["Oil", "1 tsp"]],
    st: ["Steam the idlis for 10–12 minutes.", "Pressure-cook the dal with the vegetables, then simmer with tamarind and sambar powder and temper with mustard seeds.", "Blend the coconut with roasted chana or a green chilli for the chutney."] },
  { t: "b", n: "Poha with peanuts and sprouts", ok: ["veg", "egg", "non", "vegan"], k: 365, p: 13, c: 52, f: 12, pl: [35, 45, 20], m: 15, photo: "u-poha",
    i: [["Thick poha", "50 g"], ["Moong sprouts", "0.5 cup"], ["Peanuts", "15 g"], ["Onion, peas and green chilli", "0.5 cup"], ["Mustard seeds, curry leaves, turmeric", "1 tsp"], ["Lemon and coriander", "to finish"], ["Oil", "1 tsp"]],
    st: ["Rinse the poha in a sieve and let it soften for 5 minutes.", "Fry the peanuts in the oil, then temper mustard seeds and curry leaves and cook the onion, peas and sprouts for 3 minutes.", "Add the poha, turmeric and salt, toss on low heat and finish with lemon and coriander."] },
  { t: "b", n: "Paneer bhurji with whole-wheat rotis", ok: ["veg", "egg", "non"], k: 455, p: 23, c: 41, f: 22, pl: [30, 35, 35], m: 20, photo: "paneer-bhurji",
    i: [["Paneer, crumbled", "80 g"], ["Onion, tomato and capsicum, chopped", "1 cup"], ["Turmeric, chilli, garam masala", "to taste"], ["Whole-wheat atta", "50 g (2 rotis)"], ["Oil", "1 tsp"]],
    st: ["Cook the onion and capsicum in the oil, add tomato and spices and cook until soft.", "Stir in the paneer and heat through for 2 minutes. Don't overcook it or it turns rubbery.", "Serve with fresh rotis."] },
  { t: "b", n: "Methi besan paratha with curd", ok: ["veg", "egg", "non", "jain"], k: 425, p: 16, c: 56, f: 15, pl: [30, 45, 25], m: 30, photo: "paratha",
    i: [["Whole-wheat atta", "50 g"], ["Besan", "20 g"], ["Fresh methi leaves, chopped", "0.5 cup"], ["Ajwain, chilli powder, turmeric", "a pinch each"], ["Ghee or oil", "2 tsp"], ["Thick curd", "150 g"]],
    st: ["Knead the atta, besan, methi, spices and salt into a soft dough with water.", "Roll into two parathas and cook on a hot tawa, brushing each side with a little ghee.", "Serve hot with curd."] },
  { t: "l", n: "Chole with brown rice and salad", ok: ["veg", "egg", "non", "vegan"], k: 515, p: 17, c: 82, f: 13, pl: [35, 35, 30], m: 40, photo: "u-chole",
    i: [["Chickpeas, soaked overnight", "60 g dry"], ["Brown rice", "50 g dry"], ["Onion, tomato, ginger-garlic", "1 cup"], ["Chole masala, amchur", "1 tbsp"], ["Cucumber, onion and lemon salad", "1 cup"], ["Oil", "2 tsp"]],
    st: ["Pressure-cook the chickpeas until very soft.", "Cook onion, ginger-garlic and tomato with chole masala into a thick masala, add the chickpeas and simmer 10 minutes, mashing a few.", "Serve with brown rice and the salad."] },
  { t: "l", n: "Curd rice with chana sundal", ok: ["veg", "egg", "non", "jain"], k: 495, p: 18, c: 76, f: 13, pl: [25, 40, 35], m: 20, photo: "curd-rice",
    i: [["Cooked rice", "1 cup (50 g dry)"], ["Curd", "200 g"], ["Cucumber and pomegranate", "0.5 cup"], ["Kala chana, soaked and boiled", "40 g dry"], ["Mustard seeds, curry leaves, green chilli", "1 tsp"], ["Grated coconut", "1 tbsp"], ["Oil", "1 tsp"]],
    st: ["Mash the cooled rice with curd and salt, then fold in the cucumber and pomegranate.", "Temper mustard seeds, curry leaves and chilli in the oil and pour half over the curd rice.", "Toss the boiled chana in the rest of the tempering with coconut for the sundal."] },
  { t: "l", n: "Chicken biryani with brown rice and raita", ok: ["non"], k: 540, p: 35, c: 52, f: 21, pl: [25, 40, 35], m: 50, photo: "biryani",
    i: [["Chicken, skinless", "120 g"], ["Brown basmati rice", "55 g dry"], ["Onion, tomato, mint and coriander", "1 cup"], ["Curd (marinade) and biryani masala", "3 tbsp, 1 tbsp"], ["Cucumber raita", "100 g"], ["Oil or ghee", "2 tsp"]],
    st: ["Marinate the chicken in curd and biryani masala for 20 minutes.", "Brown the onion in the oil, add the chicken, tomato and herbs and cook 10 minutes.", "Add the soaked rice and 1.5 times its volume of water, cover tightly and cook on low heat until the rice is done. Serve with raita."] },
  { t: "l", n: "Egg curry with brown rice", ok: ["egg", "non"], k: 525, p: 26, c: 55, f: 22, pl: [30, 35, 35], m: 30, photo: "egg-curry",
    i: [["Eggs, boiled", "2 whole + 2 whites"], ["Onion, tomato, ginger-garlic", "1 cup"], ["Turmeric, chilli, coriander, garam masala", "1 tbsp"], ["Brown rice", "50 g dry"], ["Cucumber salad", "1 cup"], ["Oil", "2 tsp"]],
    st: ["Cook onion and ginger-garlic in the oil until golden, add tomato and spices and cook to a thick gravy.", "Add a cup of water, simmer 5 minutes and add the halved eggs.", "Serve with brown rice and salad."] },
  { t: "l", n: "Dal bhat with vegetable tarkari", ok: ["veg", "egg", "non", "vegan"], k: 520, p: 19, c: 86, f: 11, pl: [40, 35, 25], m: 35, photo: "dal-rice",
    i: [["Masoor dal", "50 g"], ["Rice", "60 g dry"], ["Seasonal vegetables: cauliflower, beans, peas", "1.5 cups"], ["Cumin, turmeric, garlic", "to taste"], ["Oil", "2 tsp"]],
    st: ["Cook the dal with turmeric until soft and temper with cumin and garlic.", "Cook the rice.", "Sauté the vegetables with cumin and turmeric until just tender for the tarkari."] },
  { t: "d", n: "Tandoori chicken with phulkas and salad", ok: ["non"], k: 460, p: 44, c: 46, f: 11, pl: [35, 30, 35], m: 40, photo: "tandoori-chicken",
    i: [["Chicken legs, skinless", "150 g"], ["Curd and tandoori masala", "50 g, 1 tbsp"], ["Lemon, ginger-garlic", "for marinade"], ["Whole-wheat atta", "50 g (2 phulkas)"], ["Onion, cucumber and tomato salad", "1.5 cups"], ["Mint chutney", "2 tbsp"]],
    st: ["Slash the chicken and marinate in curd, lemon, ginger-garlic and tandoori masala for 20 minutes.", "Bake at 220 °C or grill for 20–25 minutes, turning once. No oil needed.", "Serve with phulkas, salad and mint chutney."] },
  { t: "d", n: "Lean mutton curry with jowar roti", ok: ["non"], k: 485, p: 31, c: 46, f: 19, pl: [30, 35, 35], m: 60, photo: "mutton-curry",
    i: [["Lean mutton, fat trimmed", "120 g"], ["Onion, tomato, ginger-garlic", "1 cup"], ["Curry spices", "1 tbsp"], ["Jowar flour", "50 g (2 rotis)"], ["Cucumber salad", "1 cup"], ["Oil", "2 tsp"]],
    st: ["Brown the onion and ginger-garlic in the oil, add tomato and spices and cook to a thick masala.", "Add the mutton and water and pressure-cook for 5–6 whistles until tender.", "Make jowar rotis on a hot tawa and serve with the salad."] },
  { t: "d", n: "Vegetable sambar with foxtail millet", ok: ["veg", "egg", "non", "vegan"], k: 390, p: 17, c: 62, f: 8, pl: [45, 30, 25], m: 35, photo: "sambar",
    i: [["Toor dal", "40 g"], ["Drumstick, pumpkin, brinjal and onion", "1.5 cups"], ["Sambar powder, tamarind", "1 tsp each"], ["Foxtail millet", "50 g dry"], ["Mustard seeds, curry leaves", "1 tsp"], ["Oil", "1 tsp"]],
    st: ["Pressure-cook the dal until soft.", "Simmer the vegetables with tamarind and sambar powder, add the dal and boil 5 minutes, then temper with mustard seeds and curry leaves.", "Cook the millet with 2.5 times its volume of water like rice and serve with the sambar."] },
  { t: "d", n: "Tomato rasam with moong dal rice and poriyal", ok: ["veg", "egg", "non", "vegan"], k: 435, p: 15, c: 66, f: 12, pl: [40, 35, 25], m: 30, photo: "rasam",
    i: [["Moong dal", "40 g"], ["Rice", "40 g dry"], ["Tomato, tamarind, rasam powder", "for rasam"], ["Beans or cabbage", "1 cup"], ["Grated coconut", "1 tbsp"], ["Oil", "2 tsp"]],
    st: ["Cook the moong dal and rice together until soft.", "Boil tomato, tamarind and rasam powder in 2 cups of water for 10 minutes and temper with mustard and cumin.", "Stir-fry the beans with mustard seeds and finish with coconut for the poriyal."] },
  { t: "s", n: "Banana oats smoothie", ok: ["veg", "egg", "non", "jain"], k: 265, p: 8, c: 41, f: 8, pl: [45, 30, 25], m: 5, photo: "smoothie",
    i: [["Toned milk", "150 ml"], ["Banana", "1 small"], ["Rolled oats", "15 g"], ["Flax seeds", "1 tsp"], ["Cinnamon or cardamom", "a pinch"]],
    st: ["Blend everything until smooth. The banana sweetens it, so no sugar is needed.", "Drink straight away."] },
  { t: "s", n: "Masala chaas with roasted makhana", ok: ["veg", "egg", "non", "jain"], k: 230, p: 8, c: 31, f: 8, pl: [0, 50, 50], m: 10, photo: "buttermilk",
    i: [["Curd, whisked with water", "100 g + 1 cup"], ["Roasted cumin, black salt, coriander", "to taste"], ["Makhana (fox nuts)", "25 g"], ["Roasted chana", "15 g"], ["Ghee", "1 tsp"]],
    st: ["Whisk the curd with water, roasted cumin, black salt and coriander.", "Roast the makhana in the ghee on low heat for 5 minutes until crisp, then toss with the chana and a pinch of salt."] },
  { t: "s", n: "Kala chana chaat", ok: ["veg", "egg", "non", "vegan"], k: 185, p: 9, c: 30, f: 3, pl: [40, 0, 60], m: 10, photo: "u-chaat",
    i: [["Kala chana, soaked and boiled", "40 g dry"], ["Onion, tomato and cucumber, chopped", "0.5 cup"], ["Lemon, chaat masala, green chilli, coriander", "to taste"]],
    st: ["Toss the boiled chana with the vegetables.", "Season with lemon, chaat masala, chilli and coriander and eat fresh."] },
  // World recipes: simple, high-protein dishes from other cuisines, made with ingredients Indian shops stock.
  { t: "b", w: true, n: "Apple cinnamon porridge with walnuts", ok: ["veg", "egg", "non", "jain"], k: 415, p: 14, c: 54, f: 16, pl: [25, 45, 30], m: 10, photo: "oatmeal",
    i: [["Rolled oats", "50 g"], ["Toned milk", "200 ml"], ["Apple, chopped", "half"], ["Walnuts", "10 g"], ["Cinnamon", "a pinch"]],
    st: ["Simmer the oats in the milk for 4–5 minutes, stirring.", "Stir in the apple and cinnamon and cook 1 minute more. The apple sweetens it, so no sugar is needed.", "Top with the walnuts."] },
  { t: "b", w: true, n: "Shakshuka with wholewheat toast", ok: ["egg", "non"], k: 420, p: 24, c: 38, f: 19, pl: [45, 25, 30], m: 25, photo: "shakshuka",
    i: [["Eggs", "3"], ["Onion, capsicum and tomato, chopped", "1.5 cups"], ["Garlic, cumin, chilli powder", "to taste"], ["Wholewheat bread", "2 slices"], ["Oil", "2 tsp"]],
    st: ["Soften the onion and capsicum in oil for 5 minutes.", "Add garlic, spices and tomato and simmer to a thick sauce, about 8 minutes.", "Make three wells, crack in the eggs, cover and cook 5–6 minutes until the whites set.", "Serve straight from the pan with toast."] },
  { t: "b", w: true, n: "Peanut butter overnight oats", ok: ["veg", "egg", "non", "vegan", "jain"], k: 400, p: 18, c: 52, f: 14, pl: [40, 40, 20], m: 5, photo: "overnight-oats",
    i: [["Rolled oats", "50 g"], ["Milk or soy milk", "200 ml"], ["Peanut butter", "1 tbsp"], ["Banana", "1 small"], ["Chia seeds", "1 tsp"]],
    st: ["Stir the oats, milk, chia seeds and peanut butter together in a jar.", "Cover and keep in the fridge overnight.", "Top with sliced banana in the morning."] },
  { t: "b", w: true, n: "Mushroom and spinach omelette", ok: ["egg", "non"], k: 380, p: 26, c: 26, f: 19, pl: [45, 20, 35], m: 10, photo: "veg-omelette",
    i: [["Eggs", "3"], ["Mushroom, spinach and tomato, chopped", "1 cup"], ["Wholewheat toast", "1 slice"], ["Salt and pepper", "to taste"], ["Oil", "1 tsp"]],
    st: ["Sauté the mushroom and spinach for 3 minutes.", "Pour in the beaten eggs and cook on low heat until just set.", "Fold and serve with toast and tomato."] },
  { t: "l", w: true, n: "Chicken burrito bowl", ok: ["non"], k: 600, p: 42, c: 66, f: 16, pl: [40, 30, 30], m: 25, photo: "burrito-bowl",
    i: [["Chicken breast", "120 g"], ["Brown rice", "50 g dry"], ["Rajma or black beans, cooked", "0.5 cup"], ["Sweet corn", "0.25 cup"], ["Tomato and onion salsa", "0.5 cup"], ["Lettuce or cabbage, shredded", "1 cup"], ["Lemon, cumin, chilli powder", "to taste"], ["Oil", "2 tsp"]],
    st: ["Rub the chicken with cumin, chilli and lemon, then pan-grill 5–6 minutes a side and slice.", "Warm the beans and corn with a pinch of cumin.", "Fill a bowl with rice, beans, corn, lettuce and salsa, and top with the chicken."] },
  { t: "l", w: true, n: "Greek salad with chickpeas", ok: ["veg", "egg", "non"], k: 480, p: 20, c: 52, f: 22, pl: [55, 15, 30], m: 10, photo: "greek-salad",
    i: [["Boiled chickpeas", "1 cup"], ["Cucumber, tomato, onion and capsicum", "2 cups"], ["Feta or paneer, cubed", "40 g"], ["Black olives", "6"], ["Olive oil and lemon juice", "1 tbsp"], ["Wholewheat pita or a phulka", "1 small"]],
    st: ["Chop the vegetables into large chunks.", "Toss with the chickpeas, olives, olive oil, lemon, salt and oregano.", "Top with the feta and serve with the pita."] },
  { t: "l", w: true, n: "Teriyaki tofu rice bowl", ok: ["veg", "egg", "non", "vegan"], k: 520, p: 26, c: 64, f: 17, pl: [40, 30, 30], m: 20, photo: "teriyaki-tofu",
    i: [["Firm tofu", "150 g"], ["Brown rice", "50 g dry"], ["Broccoli, carrot and corn", "1.5 cups"], ["Soy sauce, jaggery, ginger, garlic", "2 tbsp sauce"], ["Sesame seeds", "1 tsp"], ["Oil", "2 tsp"]],
    st: ["Press the tofu dry, cube it and pan-fry until golden.", "Simmer soy sauce, jaggery, ginger and garlic for 1 minute and toss the tofu in it.", "Steam the vegetables and serve over rice with sesame seeds."] },
  { t: "l", w: true, n: "Baked falafel hummus wrap", ok: ["veg", "egg", "non", "vegan"], k: 540, p: 20, c: 70, f: 18, pl: [40, 35, 25], m: 45, photo: "falafel-wrap",
    i: [["Chickpeas, soaked overnight", "60 g dry"], ["Onion, garlic, coriander, cumin", "0.5 cup"], ["Wholewheat roti or tortilla", "2"], ["Hummus", "2 tbsp"], ["Lettuce, tomato and cucumber", "1 cup"], ["Oil", "1 tsp"]],
    st: ["Blend the soaked chickpeas with onion, garlic, coriander and cumin into a coarse mix.", "Shape small patties, brush with oil and bake at 200 °C for 25 minutes, turning once.", "Spread hummus on the rotis, add salad and falafel, and roll up."] },
  { t: "l", w: true, n: "Egg fried rice with vegetables", ok: ["egg", "non"], k: 520, p: 22, c: 68, f: 17, pl: [40, 35, 25], m: 15, photo: "fried-rice",
    i: [["Cooked rice, ideally a day old", "1.25 cups"], ["Eggs", "2"], ["Carrot, beans, peas and spring onion", "1.5 cups"], ["Soy sauce, garlic, pepper", "1 tbsp"], ["Oil", "2 tsp"]],
    st: ["Scramble the eggs in a hot pan and set aside.", "Stir-fry the garlic and vegetables on high heat for 3 minutes.", "Add the rice and soy sauce, toss well, then fold the eggs back in."] },
  { t: "l", w: true, n: "Black bean and corn quesadilla", ok: ["veg", "egg", "non"], k: 520, p: 22, c: 64, f: 19, pl: [35, 35, 30], m: 15, photo: "quesadilla",
    i: [["Wholewheat tortilla or roti", "2"], ["Rajma or black beans, mashed", "0.5 cup"], ["Sweet corn", "0.25 cup"], ["Onion and capsicum, chopped", "0.5 cup"], ["Grated cheese", "30 g"], ["Tomato salsa", "2 tbsp"]],
    st: ["Mix the beans, corn, onion and capsicum with salt and cumin.", "Spread over one tortilla, add cheese and cover with the other.", "Toast on a tawa 2–3 minutes a side until crisp, then cut into wedges and serve with salsa."] },
  { t: "d", w: true, n: "Spinach pesto pasta with paneer", ok: ["veg", "egg", "non"], k: 560, p: 28, c: 62, f: 22, pl: [35, 35, 30], m: 20, photo: "pesto-pasta",
    i: [["Wholewheat penne", "70 g dry"], ["Spinach and basil", "2 cups"], ["Garlic and lemon", "1 clove, ½ lemon"], ["Peanuts or almonds", "1 tbsp"], ["Paneer, cubed", "80 g"], ["Cherry tomatoes", "0.5 cup"], ["Olive oil", "2 tsp"]],
    st: ["Boil the pasta in salted water and keep a little of the water.", "Blend spinach, basil, garlic, nuts, lemon and oil into a pesto.", "Toss the pasta with the pesto, a splash of pasta water, the seared paneer and tomatoes."] },
  { t: "d", w: true, n: "Thai green curry with tofu and vegetables", ok: ["veg", "egg", "non", "vegan"], k: 540, p: 22, c: 62, f: 22, pl: [50, 30, 20], m: 35, photo: "green-curry",
    i: [["Green curry paste", "1.5 tbsp"], ["Light coconut milk", "150 ml"], ["Firm tofu", "100 g"], ["Mushroom, beans, capsicum and zucchini", "1.5 cups"], ["Rice", "50 g dry"], ["Basil and lime", "to finish"]],
    st: ["Fry the curry paste in a little oil for 1 minute.", "Add the coconut milk and vegetables and simmer 8 minutes.", "Add the tofu for the last 3 minutes, finish with basil and lime and serve with rice."] },
  { t: "d", w: true, n: "Chicken and broccoli stir-fry", ok: ["non"], k: 500, p: 40, c: 46, f: 16, pl: [45, 25, 30], m: 20, photo: "chicken-stirfry",
    i: [["Chicken breast, sliced", "130 g"], ["Broccoli, capsicum and onion", "2 cups"], ["Garlic, ginger, soy sauce", "1 tbsp"], ["Brown rice or noodles", "45 g dry"], ["Oil", "2 tsp"]],
    st: ["Sear the chicken on high heat until browned and cooked through.", "Stir-fry the vegetables with garlic and ginger for 3 minutes.", "Return the chicken, add soy sauce and toss; serve over rice or noodles."] },
  { t: "d", w: true, n: "Lemon grilled fish with vegetables", ok: ["non"], k: 450, p: 38, c: 36, f: 16, pl: [50, 20, 30], m: 25, photo: "lemon-fish",
    i: [["Fish fillet (basa, seer or rohu)", "150 g"], ["Lemon, garlic, pepper", "for marinade"], ["Zucchini, capsicum and broccoli", "2 cups"], ["Sweet potato or baby potatoes", "120 g"], ["Olive oil", "2 tsp"]],
    st: ["Marinate the fish in lemon, garlic, pepper and salt for 10 minutes.", "Roast the potatoes and vegetables at 200 °C for 20 minutes.", "Grill the fish 3–4 minutes a side and serve with the vegetables."] },
  { t: "d", w: true, n: "Bean minestrone soup", ok: ["veg", "egg", "non", "vegan"], k: 420, p: 18, c: 62, f: 10, pl: [55, 25, 20], m: 40, photo: "minestrone",
    i: [["Rajma or white beans, cooked", "0.75 cup"], ["Carrot, beans, zucchini and tomato", "2 cups"], ["Small pasta or broken wheat", "30 g dry"], ["Onion, garlic, oregano", "to taste"], ["Olive oil", "2 tsp"]],
    st: ["Soften the onion and garlic in olive oil.", "Add the vegetables, tomato and 3 cups of water and simmer 15 minutes.", "Add the beans and pasta and cook 10 minutes more; season with oregano and pepper."] },
  { t: "s", w: true, n: "Greek yogurt berry parfait", ok: ["veg", "egg", "non", "jain"], k: 220, p: 14, c: 30, f: 5, pl: [45, 0, 55], m: 5, photo: "parfait",
    i: [["Greek yogurt or hung curd", "150 g"], ["Strawberries or seasonal fruit", "0.5 cup"], ["Oats or granola", "2 tbsp"], ["Honey", "1 tsp"]],
    st: ["Layer yogurt, fruit and oats in a glass.", "Drizzle with honey and eat straight away."] },
];

/**
 * Protein sides added to main meals when scaled recipes fall short of the
 * day's protein target. Nutrition is per portion (IFCT / USDA, rounded).
 * Calories stay the same: the main dish shrinks to make room.
 */
interface Booster {
  pref: string; // matches a protein chip value in OPTS.prot
  item: string;
  qty: string;
  kcal: number; p: number; c: number; f: number;
  ok: Diet[];
  avoid?: string; // matches an "avoid" chip value
  slots: MealType[];
  step: string;
}

export const BOOSTERS: Booster[] = [
  { pref: "curd", item: "Low-fat Greek yogurt or hung curd (protein side)", qty: "150 g", kcal: 90, p: 15, c: 5, f: 1,
    ok: ["veg", "egg", "non", "jain"], avoid: "dairy", slots: ["b", "l", "d"], step: "Serve with a bowl of low-fat Greek yogurt or hung curd." },
  { pref: "soya", item: "Soya chunks, soaked and squeezed (protein side)", qty: "30 g dry", kcal: 105, p: 16, c: 10, f: 0,
    ok: ["veg", "egg", "non", "vegan", "jain"], avoid: "soy", slots: ["l", "d"], step: "Boil the soya chunks 5 minutes, squeeze dry and toss them into the curry or sabzi." },
  { pref: "tofu", item: "Firm tofu (protein side)", qty: "100 g", kcal: 145, p: 17, c: 3, f: 9,
    ok: ["veg", "egg", "non", "vegan", "jain"], avoid: "soy", slots: ["b", "l", "d"], step: "Pan-sear tofu cubes with a pinch of salt and pepper and serve alongside." },
  { pref: "eggs", item: "Boiled egg whites (protein side)", qty: "3", kcal: 50, p: 11, c: 1, f: 0,
    ok: ["egg", "non"], slots: ["b", "l", "d"], step: "Boil the eggs, keep the whites and add them to the plate." },
  { pref: "chicken", item: "Grilled chicken breast (protein side)", qty: "100 g cooked", kcal: 165, p: 31, c: 0, f: 4,
    ok: ["non"], slots: ["l", "d"], step: "Grill or pan-cook the chicken breast with lemon, salt and chilli." },
];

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

/** Recipes for this meal type and person: their diet first, then Indian/world mix, then cooking time. */
function pool(t: MealType, p: Pick<Profile, "diet"> & Partial<Pick<Profile, "mix" | "cook">>): Recipe[] {
  let a = LIB.filter((r) => r.t === t && r.ok.includes(p.diet));
  if (!a.length) a = LIB.filter((r) => r.t === t && r.ok.includes("vegan"));
  if (p.mix === "indian") a = narrow(a, (r) => !r.w);
  if (p.mix === "world") a = narrow(a, (r) => !!r.w);
  return narrow(a, (r) => r.m <= (COOK_LIMIT[p.cook ?? "45"] ?? Infinity));
}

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
    const a = pool(typeOf(slot), p);
    return { slot, kcal: t.kcal * share, r: a[(dayN + i) % a.length] };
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
