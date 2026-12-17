"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ChipGroup } from "@/components/Chips";
import { FoodImage } from "@/components/FoodImage";
import { DISCLAIMER, HealthNote } from "@/components/HealthNote";
import { Icon } from "@/components/Icon";
import { isLosing, projectedLossKg, targets, validateBody } from "@/lib/nutrition";
import { allowProtein, label, OPTS, proteinTag, type Opt } from "@/lib/options";
import { todayKey, update, useStore } from "@/lib/store";
import { useAccountGate } from "@/lib/useProfile";
import type { Profile } from "@/lib/types";

type Draft = Omit<Profile, "age" | "h" | "w"> & { age: string; h: string; w: string; shops: string[]; fruit: string[] };
type ListKey = "prot" | "veg" | "grain" | "fruit" | "shops" | "avoid" | "health";

const DEFAULTS: Draft = {
  sex: "m", age: "", h: "", w: "", act: "1.375", goal: "lose", days: "30", diet: "veg", mix: "both",
  style: "balanced", prot: ["paneer", "dal", "curd"], grain: ["brown rice", "roti", "oats"],
  veg: ["broccoli", "cabbage", "cucumber", "spinach", "capsicum"], fruit: ["banana", "apple"],
  shops: [], avoid: [], meals: "4", cook: "15", budget: "mid", health: [],
};

const STEPS: [title: string, sub: string][] = [
  ["About you", "We use this to work out your calories. The plan is for adults 18 and over."],
  ["Your goal", "Pick one. You can change it any time."],
  ["What do you eat?", "Every meal and protein side will follow this."],
  ["Where do you shop?", "Pick all that you use. We choose ingredients these shops usually stock."],
  ["Foods you like", "Tap what you buy and enjoy. We build meals around these."],
  ["How much cooking?", "We match recipes to your time."],
  ["Your daily targets", "Here is your plan."],
];

/** Jain food leaves out roots and bulbs, and mushrooms. */
const JAIN_SKIP = new Set(["carrot", "sweet potato", "mushroom"]);

/** One colour per shop, for its letter badge. */
const SHOP_COLOUR: Record<string, string> = {
  DMart: "#1f7a3e", More: "#c2412c", "Reliance Smart": "#2b5c8a", "Pure O Natural": "#4f7d22", "KPN Fresh": "#b4530c",
  "Nature's Basket": "#7a4a05", BigBasket: "#5b7a1a", Blinkit: "#8a5a00", Zepto: "#5b2a86", "Swiggy Instamart": "#b4530c",
};

export default function OnboardingPage() {
  const ok = useAccountGate();
  const s = useStore();
  if (!s || !ok) return <p className="py-16 text-center text-mut">Loading…</p>;
  return <Wizard existing={s.profile} />;
}

function toDraft(p: Profile | null): Draft {
  if (!p) return structuredClone(DEFAULTS);
  return {
    ...DEFAULTS, ...structuredClone(p), age: String(p.age), h: String(p.h), w: String(p.w),
    health: p.health ?? [], shops: p.shops ?? [], fruit: p.fruit ?? DEFAULTS.fruit, mix: p.mix ?? "both",
  };
}

function toProfile(d: Draft): Profile {
  return { ...d, age: Number(d.age), h: Number(d.h), w: Number(d.w) };
}

function Wizard({ existing }: { existing: Profile | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => toDraft(existing));
  const [msg, setMsg] = useState("");

  const set = (patch: Partial<Draft>) => {
    setMsg("");
    setD((cur) => {
      const next = { ...cur, ...patch };
      if (patch.diet) {
        next.prot = cur.prot.filter((x) => allowProtein(proteinTag(x), patch.diet!));
        if (patch.diet === "jain") next.veg = cur.veg.filter((x) => !JAIN_SKIP.has(x));
      }
      return next;
    });
  };
  const toggle = (k: ListKey) => (v: string) =>
    set({ [k]: d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v] } as Partial<Draft>);

  const go = (n: number) => {
    setStep(n);
    setMsg("");
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    if (step === 0) {
      const errs = validateBody(d);
      if (errs.length) return setMsg(errs.join(" "));
    }
    if (step === 4 && !d.prot.length) return setMsg("Pick at least one protein you eat.");
    if (step < STEPS.length - 1) return go(step + 1);

    const p = toProfile(d);
    const today = todayKey();
    const withoutStart = (x: Partial<Profile>) => JSON.stringify({ ...x, start: undefined });
    const changed = withoutStart(existing ?? {}) !== withoutStart(p);
    p.start = existing?.start ?? today;
    update((st) => {
      const days = { ...st.days };
      // A changed setup makes today's plan stale; keep anything already eaten.
      if (changed && days[today]) days[today] = { ...days[today], plan: null, ate: [] };
      return { profile: p, days };
    });
    router.push(existing ? "/plan" : "/today");
  };

  const back = () => {
    if (step > 0) return go(step - 1);
    if (existing) router.push("/today");
  };

  const last = step === STEPS.length - 1;

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex gap-1.5" aria-hidden>
        {STEPS.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-grain" : "bg-line"}`} />
        ))}
      </div>
      <p className="eyebrow mt-4">Step {step + 1} of {STEPS.length}</p>
      <h1 className="h1 mt-1">{STEPS[step][0]}</h1>
      <p className="mt-1.5 text-mut">{STEPS[step][1]}</p>

      <div className="mt-5 grid gap-5">
        {step === 0 && <AboutYou d={d} set={set} />}
        {step === 1 && <GoalStep d={d} set={set} />}
        {step === 2 && (
          <div role="group" aria-label="What do you eat" className="grid grid-cols-2 gap-3">
            {OPTS.diet.map((o) => (
              <PhotoCard key={o.v} o={o} on={d.diet === o.v} onPick={() => set({ diet: o.v as Profile["diet"] })} wide={o.v === "jain"} />
            ))}
          </div>
        )}
        {step === 3 && <Shops value={d.shops} onToggle={toggle("shops")} />}
        {step === 4 && <Foods d={d} toggle={toggle} set={set} />}
        {step === 5 && <Cooking d={d} set={set} toggle={toggle} />}
        {step === 6 && <Summary d={d} />}
      </div>

      {msg ? <p className="note mt-5" role="alert">{msg}</p> : null}

      {/* Stays in reach above the phone tab bar (which only shows once a plan exists). */}
      <div className={`sticky z-10 -mx-4 mt-6 flex gap-3 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur md:bottom-0 ${existing ? "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]" : "bottom-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"}`}>
        {step > 0 || existing ? <button type="button" className="btn-alt" onClick={back}>{step === 0 ? "Cancel" : "Back"}</button> : null}
        <button type="button" className="btn flex-1" onClick={next}>
          {!last ? "Continue" : existing ? "Save changes" : "Start my plan"}
          <Icon name="arrow" className="size-5" />
        </button>
      </div>
    </div>
  );
}

type StepProps = { d: Draft; set: (p: Partial<Draft>) => void };

function AboutYou({ d, set }: StepProps) {
  return (
    <>
      <div role="group" aria-label="Sex" className="flex rounded-2xl bg-card p-1">
        {OPTS.sex.map((o) => (
          <button key={o.v} type="button" aria-pressed={d.sex === o.v} onClick={() => set({ sex: o.v as Profile["sex"] })}
            className={`min-h-11 flex-1 rounded-xl text-[15px] font-semibold transition ${d.sex === o.v ? "bg-surface shadow-soft" : "text-mut"}`}>
            {o.l}
          </button>
        ))}
      </div>
      <div className="grid gap-2.5">
        <Stepper label="Age" unit="yrs" value={d.age} placeholder={28} min={18} max={90} onChange={(v) => set({ age: v })} />
        <Stepper label="Height" unit="cm" value={d.h} placeholder={165} min={120} max={230} onChange={(v) => set({ h: v })} />
        <Stepper label="Weight" unit="kg" value={d.w} placeholder={68} min={30} max={250} onChange={(v) => set({ w: v })} />
      </div>
      <Section title="How active is your day?">
        <div className="grid gap-2">
          {OPTS.act.map((o) => (
            <button key={o.v} type="button" aria-pressed={d.act === o.v} onClick={() => set({ act: o.v })}
              className={`rounded-2xl bg-surface px-4 py-3 text-left transition ${d.act === o.v ? "ring-[2.5px] ring-btn" : "ring-1 ring-line hover:ring-leaf"}`}>
              <b className="block text-[15px]">{o.l}</b>
              <span className="text-sm text-mut">{o.hint}</span>
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

function Stepper({ label: l, unit, value, placeholder, min, max, onChange }: {
  label: string; unit: string; value: string; placeholder: number; min: number; max: number; onChange: (v: string) => void;
}) {
  const nudge = (by: number) => {
    const n = Number(value) || placeholder;
    onChange(String(Math.min(max, Math.max(min, Math.round(n + by)))));
  };
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-surface py-2 pl-4 pr-2 shadow-soft">
      <label htmlFor={`f-${l}`} className="flex-1 text-[15px] font-semibold">{l} <span className="font-normal text-mut">({unit})</span></label>
      <button type="button" aria-label={`Decrease ${l.toLowerCase()}`} onClick={() => nudge(-1)}
        className="grid size-11 place-items-center rounded-xl bg-card text-2xl leading-none">−</button>
      <input id={`f-${l}`} type="number" inputMode="decimal" value={value} placeholder={String(placeholder)} min={min} max={max}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-20 rounded-xl bg-transparent text-center font-display text-2xl font-bold outline-none placeholder:text-mut/60" />
      <button type="button" aria-label={`Increase ${l.toLowerCase()}`} onClick={() => nudge(1)}
        className="grid size-11 place-items-center rounded-xl bg-card text-2xl leading-none">+</button>
    </div>
  );
}

function GoalStep({ d, set }: StepProps) {
  return (
    <>
      <div className="grid gap-2.5">
        {OPTS.goal.map((o) => (
          <RowCard key={o.v} o={o} on={d.goal === o.v} onPick={() => set({ goal: o.v as Profile["goal"] })} />
        ))}
      </div>
      <Section title="Plan length">
        <div role="group" aria-label="Plan length" className="grid grid-cols-5 gap-2">
          {OPTS.days.map((o) => (
            <button key={o.v} type="button" aria-pressed={d.days === o.v} onClick={() => set({ days: o.v })}
              className={`min-h-14 rounded-2xl text-[15px] font-bold transition ${d.days === o.v ? "bg-ink text-bg" : "bg-surface ring-1 ring-line"}`}>
              {o.v}<span className="block text-[11px] font-semibold opacity-70">days</span>
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

function Shops({ value, onToggle }: { value: string[]; onToggle: (v: string) => void }) {
  const groups = [...new Set(OPTS.shops.map((o) => o.hint))];
  return (
    <>
      {groups.map((g) => (
        <Section key={g} title={g} small>
          <div role="group" aria-label={g} className="grid grid-cols-2 gap-2">
            {OPTS.shops.filter((o) => o.hint === g).map((o) => {
              const on = value.includes(o.v);
              return (
                <button key={o.v} type="button" aria-pressed={on} onClick={() => onToggle(o.v)}
                  className={`flex min-h-14 items-center gap-2.5 rounded-2xl bg-surface px-2.5 text-left transition ${on ? "ring-[2.5px] ring-btn" : "ring-1 ring-line hover:ring-leaf"}`}>
                  <span aria-hidden className="grid size-9 flex-none place-items-center rounded-xl font-display text-[15px] font-bold text-white"
                    style={{ background: SHOP_COLOUR[o.v] ?? "#3d463f" }}>{o.l[0]}</span>
                  <span className="text-[14px] font-semibold leading-tight">{o.l}</span>
                </button>
              );
            })}
          </div>
        </Section>
      ))}
      <p className="text-sm text-mut">Optional. Skip it if you shop all over.</p>
    </>
  );
}

function Foods({ d, toggle, set }: StepProps & { toggle: (k: ListKey) => (v: string) => void }) {
  const groups: [string, ListKey, Opt[]][] = [
    ["Protein", "prot", OPTS.prot.filter((o) => allowProtein(o.tag, d.diet))],
    ["Vegetables", "veg", OPTS.veg.filter((o) => d.diet !== "jain" || !JAIN_SKIP.has(o.v))],
    ["Grains and carbs", "grain", OPTS.grain],
    ["Fruits", "fruit", OPTS.fruit],
  ];
  return (
    <>
      {groups.map(([title, k, opts]) => {
        const picked = d[k].filter((v) => opts.some((o) => o.v === v));
        const all = picked.length === opts.length;
        return (
          <section key={k}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-mut">{title} · {picked.length} picked</h2>
              <button type="button" className="min-h-9 px-1 text-sm font-bold text-leaf"
                onClick={() => set({ [k]: all ? d[k].filter((v) => !opts.some((o) => o.v === v)) : [...new Set([...d[k], ...opts.map((o) => o.v)])] } as Partial<Draft>)}>
                {all ? "Clear" : "Select all"}
              </button>
            </div>
            <ChipGroup multi label={title} options={opts.map(({ v, l }) => ({ v, l }))} value={d[k]} onChange={toggle(k)} />
          </section>
        );
      })}
    </>
  );
}

function Cooking({ d, set, toggle }: StepProps & { toggle: (k: ListKey) => (v: string) => void }) {
  return (
    <>
      <div className="grid gap-2.5">
        {OPTS.cook.map((o) => <RowCard key={o.v} o={o} on={d.cook === o.v} onPick={() => set({ cook: o.v })} />)}
      </div>
      <Section title="Recipes from">
        <ChipGroup label="Recipes from" options={OPTS.mix} value={d.mix ?? "both"} onChange={(v) => set({ mix: v as Draft["mix"] })} />
      </Section>
      <Section title="Meals a day">
        <ChipGroup label="Meals a day" options={OPTS.meals} value={d.meals} onChange={(v) => set({ meals: v as Profile["meals"] })} />
      </Section>
      <Section title="Never include">
        <ChipGroup multi label="Never include" options={OPTS.avoid} value={d.avoid} onChange={toggle("avoid")} />
      </Section>
      <Section title="Do any of these apply to you?">
        <ChipGroup multi label="Health conditions" options={OPTS.health} value={d.health} onChange={toggle("health")} />
        <p className="mt-2 text-sm text-mut">Optional. Leave blank if none apply.</p>
      </Section>
    </>
  );
}

function Summary({ d }: { d: Draft }) {
  const p = toProfile(d);
  const t = targets(p);
  const days = Number(d.days);
  const delta = t.kcal - t.tdee;
  let note =
    isLosing(p.goal)
      ? `That's about ${t.deficit} kcal under your maintenance of ${t.tdee} kcal, roughly ${projectedLossKg(t.deficit, days).toFixed(1)} kg over ${days} days if you stick to it.` +
        (p.goal === "cut" ? ` Protein is set high, ${t.protein} g a day, to keep your muscle while you lose fat.` : "")
      : p.goal === "gain"
        ? `That's 300 kcal above your maintenance of ${t.tdee} kcal, for a slow, lean gain. Pair it with strength training.`
        : `This matches your maintenance of about ${t.tdee} kcal.`;
  if (t.capped) note += ` Your target is held at a safe minimum of ${t.kcal} kcal. To go faster, add activity rather than eating less.`;
  const nFoods = d.prot.length + d.veg.length + d.grain.length + d.fruit.length;
  const rows: [string, string][] = [
    ["Diet", label("diet", d.diet)],
    ["Shops", d.shops.length ? d.shops.slice(0, 2).join(", ") + (d.shops.length > 2 ? ` +${d.shops.length - 2}` : "") : "Anywhere"],
    ["Foods you like", `${nFoods} picked`],
    ["Cooking", `${label("cook", d.cook)} · ${label("mix", d.mix ?? "both")}`],
    ["Plan", `${d.days} days · ${label("meals", d.meals)}`],
  ];
  return (
    <div className="grid gap-4">
      <div className="rounded-3xl bg-deep p-5 text-white">
        <p className="text-sm text-white/70">Eat about</p>
        <p className="font-display text-5xl font-extrabold tracking-tight">
          {t.kcal.toLocaleString("en-IN")}<span className="ml-2 font-sans text-base font-semibold text-white/75">kcal a day</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
          <span className="rounded-full bg-white/12 px-3 py-1">{t.protein} g protein</span>
          <span className="rounded-full bg-white/12 px-3 py-1">{delta === 0 ? "Maintain" : `${delta > 0 ? "+" : ""}${delta} kcal a day`}</span>
        </div>
      </div>
      <dl className="rounded-3xl bg-surface px-4 py-1 shadow-soft">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5 last:border-0">
            <dt className="text-mut">{k}</dt><dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">{note}</p>
      <HealthNote health={p.health} />
      <p className="text-sm text-mut">{DISCLAIMER} Never below 1,200 kcal (women) or 1,500 kcal (men), and never more than 500 kcal under your needs.</p>
    </div>
  );
}

/** A photo card in a two-column grid (diet). */
function PhotoCard({ o, on, onPick, wide }: { o: Opt; on: boolean; onPick: () => void; wide?: boolean }) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick}
      className={`overflow-hidden rounded-3xl bg-surface text-left transition active:scale-[0.98] ${wide ? "col-span-2" : ""} ${on ? "ring-[3px] ring-btn" : "ring-1 ring-line"}`}>
      <FoodImage slug={o.photo} alt="" sizes="(min-width: 640px) 280px, 45vw" className={`w-full ${wide ? "aspect-[16/6]" : "aspect-[4/3]"}`} />
      <span className="block px-3 pb-3 pt-2">
        <b className="block font-display text-[17px] font-bold">{o.l}</b>
        <span className="text-[13px] text-mut">{o.hint}</span>
      </span>
    </button>
  );
}

/** A full-width choice with a small photo (goal, cooking time). */
function RowCard({ o, on, onPick }: { o: Opt; on: boolean; onPick: () => void }) {
  const [time, text] = o.hint?.includes(" · ") ? o.hint.split(" · ") : [null, o.hint];
  return (
    <button type="button" aria-pressed={on} onClick={onPick}
      className={`flex items-center gap-3.5 rounded-3xl bg-surface p-3 text-left transition ${on ? "ring-[2.5px] ring-btn" : "ring-1 ring-line hover:ring-leaf"}`}>
      <FoodImage slug={o.photo} alt="" sizes="72px" className="size-[68px] flex-none rounded-2xl" />
      <span className="min-w-0">
        {time ? <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-grain">{time}</span> : null}
        <b className="block font-display text-[17px] font-bold">{o.l}</b>
        <span className="text-[13px] text-mut">{text}</span>
      </span>
    </button>
  );
}

function Section({ title, small, children }: { title: string; small?: boolean; children: ReactNode }) {
  return (
    <section>
      <h2 className={small ? "mb-2 text-xs font-bold uppercase tracking-[0.12em] text-mut" : "mb-2.5 font-display text-[17px] font-bold"}>{title}</h2>
      {children}
    </section>
  );
}
