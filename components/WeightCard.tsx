"use client";

import { useState, type FormEvent } from "react";
import { learnBurn, MIN_LOGGED_DAYS, MIN_SPAN_DAYS, MIN_WEIGH_INS, WINDOW_DAYS } from "@/lib/adapt";
import { LIMITS, targets } from "@/lib/nutrition";
import { update, updateDay } from "@/lib/store";
import type { DayLog, Profile } from "@/lib/types";
import { Icon } from "./Icon";

const kg = (n: number) => `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;
const fmtDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Morning weigh-in, the trend, and what the app has learned about this person's real burn. */
export function WeightCard({ profile: p, days, date }: { profile: Profile; days: Record<string, DayLog>; date: string }) {
  const todayKg = days[date]?.weight;
  const [value, setValue] = useState(todayKg ? String(todayKg) : "");
  const [editing, setEditing] = useState(!todayKg);
  const r = learnBurn(p, days, date);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(value) * 10) / 10;
    if (!(n >= LIMITS.weightKg.min && n <= LIMITS.weightKg.max)) return;
    updateDay(date, (d) => ({ ...d, weight: n }));
    setEditing(false);
  };

  const apply = () => {
    if (r.status !== "ready") return;
    const w = Math.min(LIMITS.weightKg.max, Math.max(LIMITS.weightKg.min, r.trendKg));
    update((s) => (s.profile ? { ...s, profile: { ...s.profile, burnFactor: r.factor, burnAt: date, w } } : s));
  };
  const reset = () => update((s) => (s.profile ? { ...s, profile: { ...s.profile, burnFactor: undefined, burnAt: undefined } } : s));

  return (
    <section className="card grid gap-4 p-5" aria-labelledby="weight-h">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="weight-h" className="h2">Weight</h2>
        <span className="text-sm text-mut">Weigh in mornings, before breakfast</span>
      </div>

      {editing ? (
        <form onSubmit={save} className="flex items-end gap-2">
          <label className="grid flex-1 gap-1 text-sm font-medium">
            Today&rsquo;s weight (kg)
            <input className="field" type="number" inputMode="decimal" step="0.1" min={LIMITS.weightKg.min} max={LIMITS.weightKg.max}
              required value={value} onChange={(e) => setValue(e.target.value)} placeholder={String(p.w)} />
          </label>
          <button className="btn">Save</button>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-tint-leaf px-4 py-3">
          <span className="flex items-center gap-2 font-semibold text-leaf"><Icon name="check" className="size-5" strokeWidth={3} /> {kg(todayKg!)} today</span>
          <button type="button" className="text-sm font-semibold text-leaf underline-offset-4 hover:underline" onClick={() => setEditing(true)}>Change</button>
        </div>
      )}

      <Trend days={days} date={date} />

      <div className="rounded-2xl bg-card p-4">
        <p className="flex items-center gap-2 font-display text-[17px] font-semibold"><Icon name="flame" className="size-5 text-grain" /> Your real daily burn</p>
        {r.status === "need-data" ? (
          <>
            <p className="mt-1 text-sm text-mut">
              The formula guesses {targets({ ...p, burnFactor: undefined }).tdee.toLocaleString("en-IN")} kcal, but bodies differ by up to 20%.
              After two weeks of weigh-ins and food logs, the app works out yours.
            </p>
            <ul className="mt-3 grid gap-1.5 text-sm">
              <Step done={r.weighIns >= MIN_WEIGH_INS} label={`Weigh-ins: ${Math.min(r.weighIns, MIN_WEIGH_INS)} of ${MIN_WEIGH_INS}`} />
              <Step done={r.spanDays >= MIN_SPAN_DAYS} label={`Days between first and last: ${Math.min(r.spanDays, MIN_SPAN_DAYS)} of ${MIN_SPAN_DAYS}`} />
              <Step done={r.loggedDays >= MIN_LOGGED_DAYS} label={`Days with all food logged: ${Math.min(r.loggedDays, MIN_LOGGED_DAYS)} of ${MIN_LOGGED_DAYS}`} />
            </ul>
            <p className="mt-3 text-sm font-semibold">Next: {r.next}</p>
          </>
        ) : (
          <>
            <p className="mt-1">
              About <b>{(r.worthUpdating ? r.learnedBurn : r.currentBurn).toLocaleString("en-IN")} kcal</b> a day, not counting workouts.
              <span className="text-mut"> The formula guessed {r.formulaBurn.toLocaleString("en-IN")}.</span>
            </p>
            <p className="mt-1 text-sm text-mut">
              From {r.loggedDays} logged days: you ate about {r.avgEaten.toLocaleString("en-IN")} kcal a day and your weight
              {r.ratePerWeek < -0.05 ? ` went down ${kg(-r.ratePerWeek)} a week` : r.ratePerWeek > 0.05 ? ` went up ${kg(r.ratePerWeek)} a week` : " held steady"}.
            </p>
            {r.tooFast ? (
              <p className="note mt-3" role="alert">You&rsquo;re losing more than 1% of your weight a week. That&rsquo;s faster than is safe to keep up: eat a little more, and see a doctor if it continues.</p>
            ) : null}
            {r.unusual ? (
              <p className="note mt-3">This is far from the formula, which often means some meals weren&rsquo;t logged. Log everything for another week to be sure.</p>
            ) : null}
            {r.worthUpdating ? (
              <div className="mt-3 grid gap-2">
                <p className="text-sm">
                  Updating sets your daily target to <b>{targets({ ...p, burnFactor: r.factor, w: r.trendKg }).kcal.toLocaleString("en-IN")} kcal</b>
                  {" "}(now {targets(p).kcal.toLocaleString("en-IN")}) and your weight to {kg(r.trendKg)}. The safe minimum and the 500 kcal limit still apply.
                </p>
                <button type="button" className="btn" onClick={apply}>Update my targets</button>
              </div>
            ) : (
              <p className="mt-3 text-sm font-semibold text-leaf">Your targets already match how your body is responding.</p>
            )}
          </>
        )}
        {p.burnFactor && p.burnFactor !== 1 ? (
          <p className="mt-3 text-xs text-mut">
            Using your learned burn since {p.burnAt ? fmtDate(p.burnAt) : "earlier"}.{" "}
            <button type="button" className="font-semibold underline underline-offset-2 hover:text-ink" onClick={reset}>Go back to the formula</button>
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Step({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={`grid size-5 flex-none place-items-center rounded-full ${done ? "bg-btn text-btn-ink" : "ring-2 ring-line"}`} aria-hidden>
        {done ? <Icon name="check" className="size-3" strokeWidth={3} /> : null}
      </span>
      <span className={done ? "text-mut" : ""}>{label}</span>
      <span className="sr-only">{done ? "(done)" : "(not yet)"}</span>
    </li>
  );
}

/** The last four weeks of weigh-ins as a small line. */
function Trend({ days, date }: { days: Record<string, DayLog>; date: string }) {
  const end = Date.parse(`${date}T00:00:00Z`);
  const pts = Object.values(days)
    .filter((d) => d.weight && end - Date.parse(`${d.date}T00:00:00Z`) < WINDOW_DAYS * 864e5)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ x: (Date.parse(`${d.date}T00:00:00Z`) - end) / 864e5 + WINDOW_DAYS - 1, y: d.weight!, date: d.date }));
  if (pts.length < 2) return null;
  const lo = Math.min(...pts.map((p) => p.y)) - 0.5, hi = Math.max(...pts.map((p) => p.y)) + 0.5;
  const W = 300, H = 70;
  const x0 = pts[0].x, x1 = Math.max(pts.at(-1)!.x, x0 + 1);
  const X = (x: number) => ((x - x0) / (x1 - x0)) * (W - 12) + 6;
  const Y = (y: number) => H - 6 - ((y - lo) / (hi - lo)) * (H - 12);
  const first = pts[0], last = pts.at(-1)!;
  const change = Math.round((last.y - first.y) * 10) / 10;
  return (
    <figure className="grid gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-20 w-full" role="img"
        aria-label={`Weight from ${kg(first.y)} on ${fmtDate(first.date)} to ${kg(last.y)} on ${fmtDate(last.date)}`}>
        <polyline fill="none" stroke="var(--leaf)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
          points={pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")} />
      </svg>
      <figcaption className="flex justify-between text-sm text-mut">
        <span>{fmtDate(first.date)}: {kg(first.y)}</span>
        <span>{change === 0 ? "No change" : `${change > 0 ? "+" : "−"}${kg(Math.abs(change))}`}</span>
        <span>{fmtDate(last.date)}: {kg(last.y)}</span>
      </figcaption>
    </figure>
  );
}
