"use client";

import { useState } from "react";
import { PlateChart, PlateKey } from "@/components/Charts";
import { FoodImage } from "@/components/FoodImage";
import { Icon } from "@/components/Icon";
import { planDay, targets } from "@/lib/nutrition";
import { label } from "@/lib/options";
import { makeDayPlan, swapMeal } from "@/lib/planClient";
import { combineQty } from "@/lib/quantity";
import { recipeById, recipeId } from "@/lib/recipes";
import Link from "next/link";
import { getDay, todayKey, updateDay } from "@/lib/store";
import type { DayLog, Meal, Profile } from "@/lib/types";
import { useProfileOrRedirect } from "@/lib/useProfile";

export default function PlanPage() {
  const ctx = useProfileOrRedirect();
  if (!ctx) return <p className="py-16 text-center text-mut">Loading your plan…</p>;
  const date = todayKey();
  return <Plan profile={ctx.profile} day={getDay(ctx.s, date)} date={date} />;
}

function Plan({ profile: p, day, date }: { profile: Profile; day: DayLog; date: string }) {
  const t = targets(p);
  const n = planDay(p.start, date, Number(p.days));
  const plan = day.plan;
  const [busy, setBusy] = useState(false);
  const [swapping, setSwapping] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  const generate = async () => {
    setBusy(true);
    setMsg("Planning your meals… this can take up to a minute.");
    const r = await makeDayPlan(p, n);
    updateDay(date, (d) => ({ ...d, plan: r.plan, ate: [] }));
    setMsg(r.note);
    setBusy(false);
  };

  const swap = async (i: number) => {
    if (!plan) return;
    setSwapping(i);
    const r = await swapMeal(p, plan, i);
    updateDay(date, (d) => {
      if (!d.plan) return d;
      d.plan.meals[i] = { ...r.meal, slot: d.plan.meals[i].slot };
      d.ate = d.ate.filter((x) => x !== i);
      // Anything already eaten stays logged; it just stops pointing at this slot.
      d.food = d.food.map((f) => (f.mi === i ? { ...f, mi: undefined } : f));
      return d;
    });
    setMsg(r.note);
    setSwapping(null);
  };

  const ate = (i: number) => {
    updateDay(date, (d) => {
      const m = d.plan?.meals[i];
      if (!m || d.ate.includes(i)) return d;
      d.ate.push(i);
      d.food.push({ name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, src: "plan", mi: i, photo: m.photo });
      return d;
    });
  };

  const total = plan?.meals.reduce((a, m) => a + m.kcal, 0) ?? 0;
  const prot = plan?.meals.reduce((a, m) => a + m.protein, 0) ?? 0;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Day {n} of {p.days} · {label("meals", p.meals)}</p>
          <h1 className="h1 mt-1.5">Today&rsquo;s meals</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-tint-leaf px-3 py-1 text-sm font-semibold text-leaf">{t.kcal} kcal</span>
            <span className="rounded-full bg-tint-prot px-3 py-1 text-sm font-semibold text-prot">{t.protein} g protein</span>
          </div>
        </div>
        {plan ? (
          <button type="button" className="btn-alt" onClick={generate} disabled={busy}>
            <Icon name="swap" className="size-5" /> {busy ? "Planning…" : "New plan"}
          </button>
        ) : null}
      </div>

      {msg ? <p className="note" role="status">{msg}</p> : null}
      {plan?.tip ? <p className="rounded-2xl bg-tint-leaf px-4 py-3 text-sm text-ink"><b className="text-leaf">Tip:</b> {plan.tip}</p> : null}

      {!plan ? (
        <EmptyPlan kcal={t.kcal} onGo={generate} busy={busy} />
      ) : (
        <>
          <div className="grid gap-5">
            {plan.meals.map((m, i) => (
              <MealCard key={`${i}-${m.name}`} m={m} first={i === 0} done={day.ate.includes(i)} swapping={swapping === i}
                onAte={() => ate(i)} onSwap={() => swap(i)} />
            ))}
          </div>
          <p className="text-sm text-mut">
            Day total: {total} kcal · {prot} g protein
            {plan.src === "ai" ? " · AI-written plan: check quantities as you cook." : " · Built-in recipes."}
            {" "}Photos show a typical version of each dish.
          </p>
          <Grocery meals={plan.meals} />
        </>
      )}
    </div>
  );
}

function EmptyPlan({ kcal, onGo, busy }: { kcal: number; onGo: () => void; busy: boolean }) {
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-3 gap-1">
        {["idli", "dal-tadka", "palak-paneer"].map((s) => (
          <FoodImage key={s} slug={s} alt="" sizes="33vw" className="aspect-[4/5]" />
        ))}
      </div>
      <div className="p-6 text-center">
        <h2 className="h2 text-2xl">Your day isn&rsquo;t planned yet</h2>
        <p className="mx-auto mt-2 max-w-xl text-mut">
          Get breakfast to dinner with ingredients, steps and a grocery list, built around your {kcal} kcal target.
        </p>
        <button type="button" className="btn mt-4" onClick={onGo} disabled={busy}>{busy ? "Planning…" : "Make today’s plan"}</button>
      </div>
    </div>
  );
}

function MealCard({ m, first, done, swapping, onAte, onSwap }: {
  m: Meal; first: boolean; done: boolean; swapping: boolean; onAte: () => void; onSwap: () => void;
}) {
  return (
    <article className="card overflow-hidden lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="relative">
        <FoodImage slug={m.photo} alt={m.name} plate={m.plate} preload={first}
          sizes="(min-width: 1024px) 540px, 100vw" className="aspect-[4/3] w-full sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[360px]" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1b16] backdrop-blur">{m.slot}</span>
          {done ? (
            <span className="flex items-center gap-1 rounded-full bg-btn px-3 py-1 text-sm font-bold text-btn-ink">
              <Icon name="check" className="size-4" strokeWidth={3} /> Eaten
            </span>
          ) : null}
        </div>
        <div className="absolute bottom-3 left-3 flex gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-sm font-semibold text-white backdrop-blur">
            <Icon name="flame" className="size-4 text-[#f2b54a]" /> {m.kcal} kcal
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-sm font-semibold text-white backdrop-blur">
            <Icon name="clock" className="size-4" /> {m.timeMin} min
          </span>
        </div>
      </div>

      <div className="grid content-start gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <h3 className="min-w-0 flex-1 font-display text-2xl font-semibold leading-tight tracking-tight">{m.name}</h3>
          <PlateChart plate={m.plate} size={64} />
        </div>
        <Macros p={m.protein} c={m.carbs} f={m.fat} />
        <div className="rounded-2xl bg-card px-4 py-3">
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-mut">Your plate</p>
          <PlateKey plate={m.plate} />
        </div>

        <details className="group rounded-2xl border border-line px-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold text-leaf">
            Ingredients and steps
            <span aria-hidden className="text-xl transition-transform group-open:rotate-45">+</span>
          </summary>
          <ul className="pb-2">
            {m.ingredients.map((x, i) => (
              <li key={i} className="flex justify-between gap-3 border-b border-line py-1.5 last:border-0">
                <span>{x.item}</span><span className="text-right text-mut">{x.qty}</span>
              </li>
            ))}
          </ul>
          <ol className="list-decimal space-y-1 pb-4 pl-5">
            {m.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </details>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" className={`${done ? "btn-alt" : "btn"} flex-1 sm:flex-none`} onClick={onAte} disabled={done}>
            <Icon name="check" className="size-5" strokeWidth={2.5} /> {done ? "Logged" : "I ate this"}
          </button>
          <button type="button" className="btn-alt" onClick={onSwap} disabled={swapping}>
            <Icon name="swap" className="size-5" /> {swapping ? "Swapping…" : "Swap"}
          </button>
          {recipeById(recipeId({ n: m.name })) ? (
            <Link href={`/recipes/${recipeId({ n: m.name })}`} className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 font-semibold text-leaf hover:bg-card">
              <Icon name="book" className="size-5" /> Full recipe
            </Link>
          ) : null}
          <a className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 font-semibold text-ink hover:bg-card" target="_blank" rel="noopener noreferrer"
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${m.name} recipe`)}`}>
            <span className="grid size-7 place-items-center rounded-full bg-[#e5322d] text-white"><Icon name="play" className="size-3.5" /></span>
            Watch recipe
          </a>
        </div>
      </div>
    </article>
  );
}

/** Protein / carbs / fat as one bar, sized by their calories. */
function Macros({ p, c, f }: { p: number; c: number; f: number }) {
  const parts: [string, number, number, string][] = [
    ["Protein", p, p * 4, "var(--prot)"],
    ["Carbs", c, c * 4, "var(--grain)"],
    ["Fat", f, f * 9, "var(--mut)"],
  ];
  const total = parts.reduce((a, x) => a + x[2], 0) || 1;
  return (
    <div>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {parts.map(([l, , kcal, col]) => <span key={l} style={{ width: `${(kcal / total) * 100}%`, background: col }} />)}
      </div>
      <dl className="mt-2.5 grid grid-cols-3 gap-2">
        {parts.map(([l, g, , col]) => (
          <div key={l}>
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-mut">
              <span className="size-2 rounded-full" style={{ background: col }} />{l}
            </dt>
            <dd className="font-display text-lg font-bold">{g} g</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Grocery({ meals }: { meals: Meal[] }) {
  const [copied, setCopied] = useState("");
  const g = new Map<string, { name: string; qty: string[]; from: Meal[] }>();
  for (const m of meals)
    for (const x of m.ingredients) {
      const k = x.item.trim().toLowerCase();
      if (!k) continue;
      const o = g.get(k);
      if (o) { o.qty.push(x.qty); if (!o.from.includes(m)) o.from.push(m); }
      else g.set(k, { name: x.item.trim(), qty: [x.qty], from: [m] });
    }
  const items = [...g.values()];
  const copy = async () => {
    const txt = items.map((o) => `- ${o.name} ${combineQty(o.qty)}`.trim()).join("\n");
    try { await navigator.clipboard.writeText(txt); setCopied("Copied"); } catch { setCopied("Copy blocked: select the list instead"); }
    setTimeout(() => setCopied(""), 2000);
  };
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{items.length} items</p>
          <h2 className="h2 mt-1 text-2xl">Grocery list for today</h2>
        </div>
        <button type="button" className="btn-alt" onClick={copy}><Icon name="copy" className="size-5" /> {copied || "Copy list"}</button>
      </div>
      <ul className="mt-4 grid gap-x-6 sm:grid-cols-2">
        {items.map((o) => (
          <li key={o.name} className="flex items-center gap-3 border-b border-line py-2.5">
            <div className="flex flex-none -space-x-3">
              {o.from.slice(0, 2).map((m) => (
                <FoodImage key={m.name} slug={m.photo} alt="" plate={m.plate} sizes="44px"
                  className="size-11 rounded-full ring-2 ring-surface" />
              ))}
            </div>
            <span className="min-w-0 flex-1">
              {o.name}
              <span className="block text-sm text-mut">
                {combineQty(o.qty)}{o.qty.some(Boolean) ? " · " : ""}for {o.from.map((m) => m.slot.toLowerCase()).join(", ")}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
