/** What the photo check asks the AI, and the shape of the answer. Server-only use. */
import { z } from "zod";

export const ScanSchema = z.object({
  isFood: z.boolean().describe("False when the photo shows no food or drink."),
  items: z
    .array(
      z.object({
        name: z.string().describe("Dish name as an Indian household would say it, e.g. 'Toor dal', 'Phulka', 'Aloo gobi'."),
        portion: z.string().describe("Visible amount in household measures with grams, e.g. '1 katori (150 g)', '2 phulkas (60 g)'."),
        kcalLow: z.number(),
        kcalHigh: z.number(),
        protein: z.number().describe("grams"),
        carbs: z.number().describe("grams"),
        fat: z.number().describe("grams"),
      }),
    )
    .max(12),
  confidence: z.enum(["low", "medium", "high"]),
  note: z.string().describe("One short sentence on what could change the estimate most (hidden oil or ghee, portion size, filling)."),
});

export type ScanAnswer = z.infer<typeof ScanSchema>;

export const SCAN_SYSTEM = `You estimate the calories and macros of food in a photo for an Indian diet app. The person will log your numbers, so be careful and realistic, not optimistic.

How to work:
1. Name each separate food you can see. Use common Indian names for Indian dishes.
2. Judge the amount from the plate, katori, spoon, hand or packet in view. A standard steel katori holds about 150 ml; a phulka is about 30 g of atta; a ladle of dal is about 100 ml.
3. Work out each item from its ingredients using the Indian Food Composition Tables 2017 (ICMR-NIN), or USDA FoodData Central for foods not in them. Count the cooking oil or ghee a home or restaurant cook would really use: home sabzi about 1 to 2 tsp a serving, restaurant curries much more.
4. Give a calorie range that covers the honest uncertainty (usually ±15 to 25%), with protein, carbs and fat for the middle of that range. Protein × 4 + carbs × 4 + fat × 9 should land inside the range.
5. Set confidence to low when the food is hidden, mixed or the portion is hard to see.

If the photo shows no food or drink, set isFood to false and return no items. Never guess at a person, a label or anything that isn't food. This is an estimate, not medical advice.`;

export const SCAN_USER = "Estimate the calories, protein, carbs and fat in this photo.";
