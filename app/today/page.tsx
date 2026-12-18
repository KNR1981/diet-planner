"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { FoodImage } from "@/components/FoodImage";
import { HealthNote } from "@/components/HealthNote";
import { Icon } from "@/components/Icon";
import { WeightCard } from "@/components/WeightCard";
import { dayBalance, planDay, targets, workoutBurn } from "@/lib/nutrition";
import { label } from "@/lib/options";
import { getDay, todayKey, updateDay } from "@/lib/store";
import type { DayLog, Profile } from "@/lib/types";
import { useProfileOrRedirect } from "@/lib/useProfile";

export default function TodayPage() {
  const ctx = useProfileOrRedirect();
  if (!ctx) return <p className="py-16 text-center text-mut">Loading your day…</p>;
  const date = todayKey();
  return <Today profile={ctx.profile} day={getDay(ctx.s, date)} days={ctx.s.days} date={date} />;
}

const sum = (a: { [k: string]: unknown }[], k: string) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);

function Today({ profile: p, day, days, date }: { profile: Profile; day: DayLog; days: Record<string, DayLog>; date: string }) {
  const t = targets(p);
  const eaten = sum(day.food as never, "kcal");
  const protein = sum(day.food as never, "protein");
  const burned = sum(day.moves as never, "kcal");
  const bal = dayBalance(t.tdee, burned, eaten);
  const n = planDay(p.start, date, Number(p.days));
  const now = new Date();
  const heading = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const progress = Math.round((n / Number(p.days)) * 100);

  return (
    <div className="grid gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-mut">Day {n} of {p.days} · {label("diet", p.diet)}</p>
          <h1 className="h1 mt-0.5">{greeting}</h1>
        </div>
        <p className="pb-1 text-right text-sm text-mut">{heading}</p>
      </div>

      <HealthNote health={p.health ?? []} />

      <section aria-label="Today's numbers" className="grid items-center gap-5 rounded-3xl bg-deep p-5 text-white sm:grid-cols-[auto_minmax(0,1fr)]">
        <LeftRing left={t.kcal - eaten} target={t.kcal} eaten={eaten} />
        <div className="grid gap-3">
          <div>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-white/75">Protein</span>
              <b>{Math.round(protein)} / {t.protein} g</b>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15" aria-hidden>
              <div className="h-full rounded-full bg-grain" style={{ width: `${Math.min(100, (protein / t.protein) * 100)}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="rounded-2xl bg-white/10 px-3 py-2"><b className="block font-display text-xl">{Math.round(eaten)}</b><span className="text-white/70">kcal eaten</span></span>
            <span className="rounded-2xl bg-white/10 px-3 py-2"><b className="block font-display text-xl">{Math.round(burned)}</b><span className="text-white/70">kcal burned</span></span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-label={`Day ${n} of ${p.days}`} role="img">
            <div className="h-full rounded-full bg-white/60" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </section>

      <Meals day={day} date={date} />

      <Link href="/workout" className="card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5">
        <span className="grid size-12 flex-none place-items-center rounded-2xl bg-tint-grain text-grain"><Icon name="workout" className="size-6" /></span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-[17px]">{day.moves.length ? `${day.moves.length} workout${day.moves.length > 1 ? "s" : ""} logged` : "Add a workout"}</b>
          <span className="text-sm text-mut">{burned ? `About ${Math.round(burned)} kcal burned` : "A 30-minute brisk walk burns about " + workoutBurn(4.3, p.w, 30) + " kcal"}</span>
        </span>
        <Icon name="arrow" className="size-5 text-mut" />
      </Link>
      <WeightCard key={date} profile={p} days={days} date={date} />
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="h2">Today&rsquo;s balance</h2>
          <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
            <dt className="text-mut">Your body&rsquo;s normal burn{p.burnFactor && p.burnFactor !== 1 ? " (learned)" : ""}</dt><dd className="font-semibold">{t.tdee} kcal</dd>
            <dt className="text-mut">+ Workouts</dt><dd className="font-semibold">{Math.round(burned)} kcal</dd>
            <dt className="text-mut">− Eaten</dt><dd className="font-semibold">{Math.round(eaten)} kcal</dd>
          </dl>
          <div className={`mt-3 flex items-baseline justify-between rounded-2xl px-4 py-3 ${bal.isDeficit ? "bg-tint-leaf" : "bg-tint-prot"}`}>
            <span className="font-semibold">{bal.isDeficit ? "Deficit" : "Surplus"}</span>
            <span className={`font-display text-2xl font-bold ${bal.isDeficit ? "text-leaf" : "text-prot"}`}>{Math.abs(bal.balance)} kcal</span>
          </div>
          <p className="mt-3 text-sm text-mut">
            {bal.fatGrams > 0 ? `About ${bal.fatGrams} g of fat if the day ended now. ` : ""}
            Based on about 7,700 kcal per kg of fat. Day-to-day weight also moves with water and salt, so judge by the weekly trend.
          </p>
        </section>
        <Eaten day={day} date={date} />
      </div>
    </div>
  );
}

function LeftRing({ left, target, eaten }: { left: number; target: number; eaten: number }) {
  const R = 52, C = 2 * Math.PI * R;
  const share = Math.min(1, Math.max(0, eaten / target));
  const over = left < 0;
  return (
    <div className="relative mx-auto size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="10" />
        {share > 0 ? (
          <circle cx="60" cy="60" r={R} fill="none" stroke={over ? "var(--prot)" : "var(--grain)"} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${share * C} ${C}`} />
        ) : null}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <b className="font-display text-3xl font-extrabold leading-none">{Math.abs(Math.round(left)).toLocaleString("en-IN")}</b>
        <span className="mt-1 text-xs text-white/75">{over ? "kcal over" : "kcal left"}</span>
      </div>
    </div>
  );
}

function Meals({ day, date }: { day: DayLog; date: string }) {
  const meals = day.plan?.meals ?? [];
  if (!meals.length) {
    return (
      <Link href="/plan" className="card group block overflow-hidden">
        <div className="grid grid-cols-3 gap-1">
          {["moong-chilla", "shakshuka", "palak-paneer"].map((s, i) => (
            <FoodImage key={s} slug={s} alt="" preload={i === 0} sizes="33vw" className="aspect-[4/3]" />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="h2 text-2xl">Plan today&rsquo;s meals</h2>
            <p className="text-mut">Breakfast to dinner, built around your calories.</p>
          </div>
          <span className="btn">Make today&rsquo;s plan</span>
        </div>
      </Link>
    );
  }
  const toggle = (i: number) =>
    updateDay(date, (d) => {
      const m = d.plan?.meals[i];
      if (!m) return d;
      if (d.ate.includes(i)) {
        d.ate = d.ate.filter((x) => x !== i);
        d.food = d.food.filter((f) => f.mi !== i);
      } else {
        d.ate.push(i);
        d.food.push({ name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, src: "plan", mi: i, photo: m.photo });
      }
      return d;
    });
  return (
    <section aria-label="Today's meals">
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="h2">Today&rsquo;s meals</h2>
        <Link href="/plan" className="text-sm font-semibold text-leaf hover:underline">Recipes</Link>
      </div>
      <ul className="grid gap-2.5">
        {meals.map((m, i) => {
          const done = day.ate.includes(i);
          return (
            <li key={i} className="flex items-center gap-3 rounded-3xl bg-surface p-2.5 pr-3 shadow-soft">
              <Link href="/plan" className="flex min-w-0 flex-1 items-center gap-3">
                <FoodImage slug={m.photo} alt={m.name} plate={m.plate} preload={i === 0} sizes="64px" className="size-16 flex-none rounded-2xl" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-grain">{m.slot}</span>
                  <b className={`block truncate font-display text-[16px] font-semibold ${done ? "text-mut line-through decoration-1" : ""}`}>{m.name}</b>
                  <span className="text-[13px] text-mut">{m.kcal} kcal · {m.protein} g protein</span>
                </span>
              </Link>
              <button type="button" onClick={() => toggle(i)} aria-pressed={done} aria-label={done ? `Mark ${m.name} as not eaten` : `Mark ${m.name} as eaten`}
                className={`grid size-11 flex-none place-items-center rounded-full transition ${done ? "bg-btn text-btn-ink" : "ring-2 ring-line hover:ring-leaf"}`}>
                {done ? <Icon name="check" className="size-5" strokeWidth={3} /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
function Eaten({ day, date }: { day: DayLog; date: string }) {
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [prot, setProt] = useState("");

  const remove = (i: number) =>
    updateDay(date, (d) => {
      const [f] = d.food.splice(i, 1);
      if (f?.mi != null) d.ate = d.ate.filter((x) => x !== f.mi);
      return d;
    });

  const add = (e: FormEvent) => {
    e.preventDefault();
    const k = Math.max(0, Math.min(5000, Number(kcal) || 0));
    updateDay(date, (d) => {
      d.food.push({ name: name.trim() || "Food", kcal: k, protein: Math.max(0, Number(prot) || 0), src: "manual" });
      return d;
    });
    setName(""); setKcal(""); setProt("");
  };

  return (
    <section className="card p-5">
      <h2 className="h2">Eaten today</h2>
      <ul className="mt-2">
        {day.food.length ? (
          day.food.map((f, i) => (
            <li key={i} className="flex items-center gap-3 border-b border-line py-2">
              {f.src !== "manual" ? (
                <FoodImage slug={f.photo} alt="" sizes="48px" className="size-12 flex-none rounded-2xl" />
              ) : (
                <span aria-hidden className="grid size-12 flex-none place-items-center rounded-2xl bg-tint-grain text-grain"><Icon name="plus" /></span>
              )}
              <span className="min-w-0 flex-1">
                {f.name}
                <span className="block text-sm text-mut">{Math.round(f.kcal)} kcal · {Math.round(f.protein)} g protein</span>
              </span>
              <button type="button" className="size-11 text-2xl text-mut hover:text-ink" aria-label={`Remove ${f.name}`} onClick={() => remove(i)}>×</button>
            </li>
          ))
        ) : (
          <li className="py-2 text-mut">Nothing yet. Tap &ldquo;I ate this&rdquo; on a planned meal, or add food below.</li>
        )}
      </ul>
      <form onSubmit={add} className="mt-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="col-span-2 grid gap-1 text-sm font-medium sm:col-span-1">Food
          <input className="field" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 2 idlis with sambar" />
        </label>
        <label className="grid gap-1 text-sm font-medium">kcal
          <input className="field" required type="number" min={0} max={5000} inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-medium">Protein g
          <input className="field" type="number" min={0} max={300} inputMode="numeric" value={prot} onChange={(e) => setProt(e.target.value)} />
        </label>
        <button className="btn col-span-2 sm:col-span-1">Add</button>
      </form>
    </section>
  );
}
