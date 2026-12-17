# Diet Planner

Free, visual-first diet app for Indian users: real food photos are the core of the UI.

- Full plan: see PROJECT_BRIEF.md (stack, screens, calorie rules, safety limits).
- Reference implementation: prototype.html (logic, AI prompts, 15 built-in recipes).
- Food photos: food-photos.json (Wikimedia Commons URLs + licence + artist). Download the chosen ones into public/food/ and credit them on a Credits page.

Conventions
- Next.js App Router + TypeScript + Tailwind; Supabase for auth and data; Anthropic API only from server routes (never expose the key).
- Keep calorie maths in one module (lib/nutrition.ts) with unit tests.
- Every meal card shows a real photo; never render a broken image.
- Safety: adults 18+, calorie floor 1,200 (women) / 1,500 (men), max 500 kcal/day deficit, "estimate, not medical advice" note.
