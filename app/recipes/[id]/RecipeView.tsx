"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandPicks } from "@/components/BrandPicks";
import { FoodImage } from "@/components/FoodImage";
import { Icon } from "@/components/Icon";
import { VegMark } from "@/components/VegMark";
import { brandGuide } from "@/lib/brands";
import { targets } from "@/lib/nutrition";
import { recipeById, recipeForPerson, recipeKind, recipeMeal } from "@/lib/recipes";
import { todayKey, updateDay, useStore } from "@/lib/store";

export function RecipeView({ id }: { id: string }) {
  const r = recipeById(id)!;
  const s = useStore();
  const router = useRouter();
  const p = s?.profile ?? null;
  // Scaled to the person's calories for this meal once we know them; the listed portion until then.
  const m = p ? recipeForPerson(r, p, targets(p)) : recipeMeal(r);
  const veg = recipeKind(r) === "veg";
  const guide = brandGuide(m.ingredients, p);

  const ate = () => {
    updateDay(todayKey(), (d) => {
      d.food.push({ name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, src: "plan", photo: m.photo });
      return d;
    });
    router.push("/today");
  };

  return (
    <article className="-mx-4 -mt-6 grid gap-5 pb-24 md:mx-auto md:mt-0 md:max-w-3xl md:pb-0">
      <div className="relative md:overflow-hidden md:rounded-3xl">
        <FoodImage slug={m.photo} alt={m.name} plate={m.plate} preload sizes="(min-width: 768px) 768px, 100vw" className="h-64 w-full sm:h-80" />
        <Link href="/recipes" aria-label="Back to recipes"
          className="absolute left-3 top-3 grid size-11 place-items-center rounded-full bg-white/95 text-[#141a16] shadow-soft">
          <Icon name="back" className="size-5" strokeWidth={2.4} />
        </Link>
        <a target="_blank" rel="noopener noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${m.name} recipe`)}`}
          className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full bg-white/95 pl-1.5 pr-4 text-sm font-semibold text-[#141a16] shadow-soft">
          <span className="grid size-8 place-items-center rounded-full bg-[#e5322d] text-white"><Icon name="play" className="size-3.5" /></span>
          Recipe video
        </a>
      </div>

      <div className="grid gap-5 px-4 md:px-0">
        <header>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-mut">
            <VegMark veg={veg} /> {r.w ? "World" : "Indian"} · {m.slot} · {m.timeMin} min
          </p>
          <h1 className="h1 mt-1.5">{m.name}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
            <span className="rounded-full bg-tint-leaf px-3 py-1 text-leaf">{m.kcal} kcal</span>
            <span className="rounded-full bg-tint-prot px-3 py-1 text-prot">{m.protein} g protein</span>
            <span className="rounded-full bg-card px-3 py-1 text-ink/80">{p ? "Scaled for you" : "One portion"}</span>
          </div>
        </header>

        <section className="card p-4 sm:p-5">
          <h2 className="h2">Ingredients</h2>
          <ul className="mt-2">
            {m.ingredients.map((x, i) => (
              <li key={i} className="flex justify-between gap-4 border-b border-line py-2 last:border-0">
                <span>{x.item}</span><span className="flex-none text-right font-semibold">{x.qty}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-4 sm:p-5">
          <h2 className="h2">Steps</h2>
          <ol className="mt-3 grid gap-3">
            {m.steps.map((st, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-7 flex-none place-items-center rounded-full bg-tint-grain font-display text-sm font-bold text-grain">{i + 1}</span>
                <span className="pt-0.5">{st}</span>
              </li>
            ))}
          </ol>
        </section>

        {guide ? <BrandPicks guide={guide} /> : null}

        <p className="text-sm text-mut">Calories and protein are estimates, not medical advice. The photo shows a typical version of the dish.</p>
      </div>

      {/* Sits above the phone tab bar, which only shows once someone has a plan. */}
      <div className={`fixed inset-x-0 z-20 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0 ${p ? "bottom-[calc(4rem+env(safe-area-inset-bottom))]" : "bottom-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"}`}>
        {p ? (
          <button type="button" className="btn w-full md:w-auto" onClick={ate}>
            <Icon name="check" className="size-5" strokeWidth={2.5} /> I ate this · {m.kcal} kcal
          </button>
        ) : (
          <Link href="/onboarding" className="btn w-full md:w-auto">Scale it to my calories <Icon name="arrow" className="size-5" /></Link>
        )}
      </div>
    </article>
  );
}
