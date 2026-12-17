"use client";

import Link from "next/link";
import { useState } from "react";
import { ACTIVITIES, MAX_MINUTES, MINUTE_CHOICES, activityById, cleanMinutes } from "@/lib/activities";
import { Icon } from "@/components/Icon";
import { workoutBurn } from "@/lib/nutrition";
import { getDay, todayKey, updateDay } from "@/lib/store";
import type { DayLog, Profile } from "@/lib/types";
import { useProfileOrRedirect } from "@/lib/useProfile";

export default function WorkoutPage() {
  const ctx = useProfileOrRedirect();
  if (!ctx) return <p className="py-16 text-center text-mut">Loading…</p>;
  const date = todayKey();
  return <Workout profile={ctx.profile} day={getDay(ctx.s, date)} date={date} />;
}

function Workout({ profile: p, day, date }: { profile: Profile; day: DayLog; date: string }) {
  const [actId, setActId] = useState(ACTIVITIES[0].id);
  const [minutes, setMinutes] = useState("30");
  const act = activityById(actId) ?? ACTIVITIES[0];
  const min = cleanMinutes(minutes);
  const burn = workoutBurn(act.met, p.w, min);
  const total = day.moves.reduce((a, m) => a + m.kcal, 0);

  const add = () => {
    if (!min) return;
    updateDay(date, (d) => {
      d.moves.push({ name: act.name, min, kcal: burn });
      return d;
    });
  };
  const remove = (i: number) => updateDay(date, (d) => { d.moves.splice(i, 1); return d; });

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm font-semibold text-mut">Counted at your weight, {p.w} kg</p>
        <h1 className="h1 mt-0.5">Add a workout</h1>
        <p className="mt-1 text-mut">Pick what you did and for how long.</p>
      </div>

      <section className="card grid gap-5 p-5 sm:p-6">
        <div>
          <h2 className="h2 mb-3">Activity</h2>
          <div role="group" aria-label="Activity" className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {ACTIVITIES.map((a) => {
              const on = a.id === actId;
              return (
                <button key={a.id} type="button" aria-pressed={on} onClick={() => setActId(a.id)}
                  className={`min-h-16 rounded-2xl px-2.5 py-2 text-left transition active:scale-[0.97] ${on ? "bg-ink text-bg" : "bg-surface ring-1 ring-line hover:ring-leaf"}`}>
                  <span className="block text-[13px] font-bold leading-tight">{a.name}</span>
                  <span className="mt-0.5 block text-[11px] opacity-70">{a.hint}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <h2 className="h2 mb-3">Minutes</h2>
          <div role="group" aria-label="Minutes" className="flex flex-wrap gap-2">
            {MINUTE_CHOICES.map((m) => {
              const on = m === min;
              return (
                <button key={m} type="button" aria-pressed={on} onClick={() => setMinutes(String(m))}
                  aria-label={`${m} minutes`} className="chip min-w-16 justify-center">
                  {m}
                </button>
              );
            })}
          </div>
          <label className="mt-3 grid max-w-44 gap-1 text-sm font-medium">Or type minutes
            <input className="field" type="number" min={1} max={MAX_MINUTES} inputMode="numeric" value={minutes}
              onChange={(e) => setMinutes(e.target.value)} />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-deep p-5 text-white">
          <div>
            <p className="font-display text-5xl font-bold tracking-tight" aria-live="polite">≈ {burn}<span className="ml-1.5 text-2xl font-semibold text-white/80">kcal</span></p>
            <p className="text-sm text-white/75">
              {min ? `${act.name}, ${min} min, on top of your normal day` : "Enter how many minutes"}
            </p>
          </div>
          <button type="button" className="btn bg-surface text-ink hover:brightness-95" onClick={add} disabled={!min}><Icon name="plus" className="size-5" strokeWidth={2.5} /> Add workout</button>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="h2">Today&rsquo;s workouts</h2>
          {day.moves.length ? <span className="text-mut">{Math.round(total)} kcal in all</span> : null}
        </div>
        <ul className="mt-2">
          {day.moves.length ? (
            day.moves.map((m, i) => {
              return (
                <li key={i} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                  <span aria-hidden className="grid size-12 flex-none place-items-center rounded-2xl bg-tint-grain text-grain"><Icon name="workout" className="size-6" /></span>
                  <span className="min-w-0 flex-1">
                    {m.name}
                    <span className="block text-sm text-mut">{m.min} min · {m.kcal} kcal</span>
                  </span>
                  <button type="button" className="size-11 text-2xl text-mut hover:text-ink" aria-label={`Remove ${m.name}`} onClick={() => remove(i)}>×</button>
                </li>
              );
            })
          ) : (
            <li className="py-2 text-mut">No workouts logged today.</li>
          )}
        </ul>
        {day.moves.length ? (
          <p className="mt-3 text-sm"><Link href="/today" className="font-semibold text-leaf hover:underline">See today&rsquo;s balance →</Link></p>
        ) : null}
        <p className="mt-3 text-sm text-mut">
          Uses standard MET values: kcal = (MET − 1) × your weight ({p.w} kg) × hours. It leaves out your resting burn,
          which your daily target already counts. These are estimates, not medical advice.
        </p>
      </section>
    </div>
  );
}
