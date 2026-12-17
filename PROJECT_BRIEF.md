# Diet Planner — project brief for Claude Code

A free, visual-first diet app for Indian users. Real food photos are the core of the UI.

## Files in this folder
- `prototype.html` — working single-file prototype (setup wizard, AI meal plan, photo scan, workout log, daily balance). Reuse its logic, prompts, calorie maths and the 15 built-in recipes.
- `food-photos.json` — 247 free-licence Wikimedia Commons photos for 44 Indian dishes (`url`, `license`, `artist`, `page`). Pick the best photo per dish, download and optimise them into `public/food/`, and credit each one on an About/Credits page.

## Reference apps (the founder's examples)
- The Plate Plan — https://www.theplateplan.com/collections/what-to-cook-tonight — AI weekly meal plans, swap a single meal, one combined grocery list.
- Harvard Healthy Eating Plate — https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/ — ½ vegetables and fruit, ¼ whole grains, ¼ healthy protein, healthy oils, water; limit refined grains, sugary drinks, processed meat, butter. This is the rule every plan follows.
- Fit Diaries (Hyderabad) — https://fitdiaries.in/ — plates built from protein + smart carbs + veggies + dip, veg / veg+egg / everything filters, Lean / Balanced / Power protein tiers, photo-a-meal feature, playful food-diary mascot.

## Original idea, in the founder's words (summary)
Pick everything by tapping, with nothing typed in: number of days, diet style, meat or veg, ingredients. The app then gives the whole day's meals with preparation and ingredients, A to Z. You upload a photo of your food and it shows calories and protein. You enter workout and cardio time and it shows that day's loss based on the diet. Free app. Visuals come first: real food photos everywhere.

## Stack
- Next.js (App Router, TypeScript) as an installable PWA, Tailwind, deployed on Vercel
- Supabase: auth (Google + phone OTP), Postgres for profiles, daily logs and plans
- AI: Anthropic API from server routes only (meal plans, swaps, photo scanning). Cache plans; limit free photo scans per day
- Nutrition data: IFCT 2017 (Indian Food Composition Tables, NIN Hyderabad) + USDA FoodData Central. The AI picks dishes and portions; calories and macros come from the database

## Screens (visual-first)
1. **Onboarding:** tap-to-select only. Sex, age, height, weight, daily routine, goal, days (7/14/30/60/90), diet (veg/egg/non-veg/vegan/Jain), cuisine, plan style, favourite proteins/grains/veg as photo chips, allergies, meals per day, cook time, budget
2. **Today:** big hero of today's meal photos, calorie ring, protein bar, balance (maintenance + workouts − eaten = deficit → est. fat g)
3. **Meal plan:** full-width photo card per meal, Harvard plate chart (½ veg, ¼ grain, ¼ protein), macros, ingredients, steps, Swap, "I ate this", YouTube recipe link, grocery list with thumbnails
4. **Scan food:** camera/upload → dish name, portion, kcal range, macros; user picks portion (½, 1, 1.5, 2×) → log
5. **Workout:** activity photo chips + minutes → kcal = (MET − 1) × kg × hours
6. **Progress:** weight trend (weekly average), streaks

## Rules
- Mifflin-St Jeor BMR × activity; lose = −min(500, 20%); floor 1,200 kcal (women) / 1,500 (men); gain = +300
- Adults 18+ only; show "estimate, not medical advice" and a doctor note for pregnancy, diabetes, heart or kidney conditions
- Every AI-planned meal maps to the closest photo in `public/food/`; when there's no match, show an illustrated fallback, never a broken image
- Indian English copy; ₹ for prices

## First task
Scaffold the Next.js app, import the photos, and rebuild the prototype's screens with photo-first cards. Get onboarding → meal plan working end to end with Supabase before adding scanning.
