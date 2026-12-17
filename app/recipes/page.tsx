"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FoodImage } from "@/components/FoodImage";
import { VegMark } from "@/components/VegMark";
import { LIB, RECIPE_FILTERS, defaultFilter, matchesFilter, recipeId, recipeKind, type RecipeFilter } from "@/lib/recipes";
import { useStore } from "@/lib/store";
import type { Diet } from "@/lib/types";

type Time = "all" | "easy" | "medium" | "long";
type Origin = "all" | "indian" | "world";

const TIMES: [Time, string][] = [["all", "Any time"], ["easy", "Easy"], ["medium", "Medium"], ["long", "Takes time"]];
const ORIGINS: [Origin, string][] = [["all", "All"], ["indian", "Indian"], ["world", "World"]];
const effort = (m: number): Exclude<Time, "all"> => (m <= 20 ? "easy" : m <= 40 ? "medium" : "long");
const EFFORT_LOOK = { easy: ["Easy", "bg-tint-leaf text-leaf"], medium: ["Medium", "bg-tint-grain text-[#7a4a05] dark:text-grain"], long: ["Takes time", "bg-tint-prot text-prot"] } as const;

export default function RecipesPage() {
  const s = useStore();
  if (!s) return <p className="py-16 text-center text-mut">Loading recipes…</p>;
  return <Library initialDiet={s.profile?.diet} />;
}

function Library({ initialDiet }: { initialDiet: Diet | undefined }) {
  const [diet, setDiet] = useState<RecipeFilter>(defaultFilter(initialDiet));
  const [time, setTime] = useState<Time>("all");
  const [origin, setOrigin] = useState<Origin>("all");

  const list = LIB.filter((r) => matchesFilter(r, diet))
    .filter((r) => time === "all" || effort(r.m) === time)
    .filter((r) => origin === "all" || (origin === "world") === !!r.w);

  return (
    <div className="grid gap-4">
      <div>
        <p className="text-sm font-semibold text-mut">{list.length} recipes match</p>
        <h1 className="h1">Recipes</h1>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Diet">
        {RECIPE_FILTERS.map((o) => (
          <Pill key={o.v} on={diet === o.v} onClick={() => setDiet(o.v)}>{o.l}</Pill>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 -mt-1 flex items-center gap-2 overflow-x-auto px-4">
        <div className="flex gap-2" role="group" aria-label="Cooking time">
          {TIMES.map(([v, l]) => <Pill key={v} small on={time === v} onClick={() => setTime(v)}>{l}</Pill>)}
        </div>
        <span aria-hidden className="h-6 w-px flex-none bg-line" />
        <div className="flex gap-2" role="group" aria-label="Cuisine">
          {ORIGINS.map(([v, l]) => <Pill key={v} small on={origin === v} onClick={() => setOrigin(v)}>{l}</Pill>)}
        </div>
      </div>

      {list.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((r, i) => {
            const [eLabel, eLook] = EFFORT_LOOK[effort(r.m)];
            const veg = recipeKind(r) === "veg";
            return (
              <li key={r.n}>
                <Link href={`/recipes/${recipeId(r)}`} className="group block h-full overflow-hidden rounded-3xl bg-surface shadow-soft transition hover:-translate-y-0.5">
                  <FoodImage slug={r.photo} alt={r.n} preload={i < 4} sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 46vw"
                    className="aspect-[4/3] w-full [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-[1.03]" />
                  <div className="grid gap-1.5 p-3">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-mut">
                      <VegMark veg={veg} />{r.w ? "World" : "Indian"}
                    </span>
                    <b className="font-display text-[15px] font-semibold leading-snug">{r.n}</b>
                    <span className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                      <span className="rounded-full bg-card px-2 py-0.5 text-ink/80">{r.m} min</span>
                      <span className={`rounded-full px-2 py-0.5 ${eLook}`}>{eLabel}</span>
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="card p-6 text-center text-mut">No recipes match all three filters. Try &ldquo;Any time&rdquo; or &ldquo;All&rdquo;.</p>
      )}
    </div>
  );
}

function Pill({ on, onClick, small, children }: { on: boolean; onClick: () => void; small?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`flex-none whitespace-nowrap font-semibold transition ${small ? "min-h-10 rounded-xl px-3 text-[13px]" : "min-h-11 rounded-full px-4 text-sm"} ${on ? "bg-ink text-bg" : "bg-surface text-ink ring-1 ring-line hover:ring-leaf"}`}>
      {children}
    </button>
  );
}
