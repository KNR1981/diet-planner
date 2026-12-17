# Diet Planner

Free, photo-first diet app for Indian users. See `PROJECT_BRIEF.md` for the full plan and `CLAUDE.md` for conventions.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY for AI meal plans
npm run dev                  # http://localhost:3000
```

Without an API key the meal plan uses the 15 built-in recipes from the prototype, scaled to your calories.

## Scripts

- `npm test`: unit tests for calorie maths (`lib/nutrition.ts`) and photo matching (`lib/photos.ts`)
- `npm run typecheck`, `npm run lint`, `npm run build`

## Layout

| Path | What |
| --- | --- |
| `app/onboarding`, `app/today`, `app/plan` | The three screens built so far |
| `app/credits` | Photo credits (required by the CC licences) |
| `app/api/plan` | Server route that calls the Anthropic API (key stays on the server) |
| `lib/nutrition.ts` | All calorie maths: BMR, targets, floors, deficit cap, balance |
| `lib/photos.ts` | Maps dish names to photos; never shows meat/egg photos for veg dishes |
| `lib/recipes.ts` | Built-in recipes (fallback when AI is unavailable) |
| `lib/store.ts` | Persistence (localStorage for now; swap point for Supabase) |
| `public/food/` | 40 dish photos, 960px WebP, from Wikimedia Commons |
| `data/food-photos.manifest.json` | Photo source, artist and licence for each file |

## Not done yet

Supabase auth/data, Scan food, Workout and Progress screens, IFCT nutrition lookup, PWA manifest, rate limiting on `/api/plan`.
