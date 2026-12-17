"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FoodImage } from "@/components/FoodImage";
import { Icon } from "@/components/Icon";
import { dishItem, dishesFor, searchDishes, type Dish } from "@/lib/dishes";
import { matchPhoto } from "@/lib/photos";
import { EMPTY_RESULT, EXAMPLE_RESULT, PORTIONS, SCAN_MESSAGES, analyzeFoodPhoto, scanToEntry, scanTotals, type ScanError, type ScanResult } from "@/lib/scan";
import { todayKey, updateDay } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { useProfileOrRedirect } from "@/lib/useProfile";

export default function ScanPage() {
  const ctx = useProfileOrRedirect();
  if (!ctx) return <p className="py-16 text-center text-mut">Loading…</p>;
  return <Scan profile={ctx.profile} />;
}

type Status = "idle" | "checking" | ScanError;
type Shown = { r: ScanResult; example: boolean; id: number };

function Scan({ profile: p }: { profile: Profile }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<Shown | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const show = (r: ScanResult, example = false) => setResult({ r, example, id: Date.now() });

  const pick = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStatus("idle");
    setResult(null);
  };

  const check = async () => {
    if (!file) return;
    setStatus("checking");
    const out = await analyzeFoodPhoto(file);
    if ("result" in out) {
      show(out.result);
      setStatus("idle");
    } else {
      setStatus(out.error);
      show(EMPTY_RESULT); // always let them pick the dishes by hand
    }
  };

  const failed = status !== "idle" && status !== "checking";

  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Photo check</p>
        <h1 className="h1 mt-1.5">Scan your food</h1>
        <p className="mt-1 text-mut">Photograph your plate for calories, protein, carbs and fat, or pick the dishes yourself.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card grid content-start gap-4 p-5">
          <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-line bg-gradient-to-br from-tint-grain via-card to-tint-leaf">
            {preview ? (
              // A local photo the person just picked: a plain img, as next/image can't optimise blob URLs.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Your food photo" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="grid aspect-[4/3] place-items-center p-6 text-center">
                <div>
                  <span aria-hidden className="mx-auto grid size-16 place-items-center rounded-full bg-surface text-leaf shadow-soft"><Icon name="camera" className="size-8" strokeWidth={1.8} /></span>
                  <p className="mt-3 font-display text-xl font-semibold">Take or choose a photo</p>
                  <p className="text-sm text-mut">One plate or bowl, from above, in good light</p>
                </div>
              </div>
            )}
          </div>

          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-alt" onClick={() => camera.current?.click()}><Icon name="camera" /> Camera</button>
            <button type="button" className="btn-alt" onClick={() => gallery.current?.click()}><Icon name="image" /> Gallery</button>
          </div>
          <button type="button" className="btn" onClick={check} disabled={!file || status === "checking"}>
            {status === "checking" ? "Looking at your plate…" : "Check calories"}
          </button>

          {failed ? (
            <div className="note" role="status">
              {SCAN_MESSAGES[status as ScanError]}
              <div className="mt-2">
                <button type="button" className="font-semibold underline underline-offset-4" onClick={() => show(EXAMPLE_RESULT, true)}>
                  See an example photo result
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="justify-self-start font-semibold text-leaf underline-offset-4 hover:underline" onClick={() => show(EMPTY_RESULT)}>
              No photo? Pick the dishes yourself →
            </button>
          )}
        </section>

        {result ? <ResultCard key={result.id} r={result.r} example={result.example} diet={p.diet} /> : <EmptyResult />}
      </div>
    </div>
  );
}

function EmptyResult() {
  return (
    <section className="card overflow-hidden">
      <div className="grid grid-cols-3 gap-1 opacity-80">
        {["idli", "dal-rice", "paneer-tikka"].map((s) => <FoodImage key={s} slug={s} alt="" sizes="(min-width: 768px) 160px, 33vw" className="aspect-square" />)}
      </div>
      <div className="p-5">
        <h2 className="h2">Your estimate shows here</h2>
        <p className="mt-1 text-mut">
          Each item on the plate, its portion, calories and protein, carbs and fat. Fix anything it got wrong, choose how much you ate and add it to today.
        </p>
      </div>
    </section>
  );
}

function ResultCard({ r, example, diet }: { r: ScanResult; example: boolean; diet: Profile["diet"] }) {
  const [ai, setAi] = useState(r.items);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [mult, setMult] = useState(1);
  const [added, setAdded] = useState(false);
  const dishes = useMemo(() => dishesFor(diet), [diet]);

  const picked = dishes.filter((d) => picks[d.id]).map((d) => ({ d, item: dishItem(d, picks[d.id]) }));
  const all: ScanResult = { ...r, items: [...ai, ...picked.map((x) => x.item)] };
  const t = scanTotals(all, mult);
  const photos = all.items.map((x, i) => (i >= ai.length ? picked[i - ai.length].d.photo ?? null : matchPhoto(x.name, diet)));
  const onlyPicked = !ai.length;

  const changed = () => setAdded(false);
  const step = (id: string, by: number) => {
    setPicks((s) => {
      const n = Math.max(0, (s[id] ?? 0) + by);
      const next = { ...s };
      if (n) next[id] = n;
      else delete next[id];
      return next;
    });
    changed();
  };

  const add = () => {
    updateDay(todayKey(), (d) => {
      d.food.push(scanToEntry(all, mult, photos.find(Boolean) ?? null));
      return d;
    });
    setAdded(true);
  };

  return (
    <section className="card grid content-start gap-4 p-5" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <h2 className="h2">{onlyPicked ? "What's on your plate" : "Result"}</h2>
        {example ? <span className="rounded-full bg-note px-3 py-1 text-sm font-semibold text-note-ink">Example only</span> : null}
      </div>

      {all.items.length ? (
        <>
          <ul>
            {ai.map((x, i) => (
              <li key={`ai${i}`} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <FoodImage slug={photos[i]} alt="" sizes="56px" className="size-14 flex-none rounded-xl" />
                <span className="min-w-0 flex-1">
                  <b className="font-semibold">{x.name}</b>
                  <span className="block text-sm text-mut">{x.portion} · P {x.protein} · C {x.carbs} · F {x.fat} g</span>
                </span>
                <span className="whitespace-nowrap text-right font-semibold">{Math.round(x.kcalLow * mult)}–{Math.round(x.kcalHigh * mult)}<span className="block text-xs font-normal text-mut">kcal</span></span>
                {example ? null : (
                  <button type="button" aria-label={`Remove ${x.name}`} className="grid size-11 flex-none place-items-center rounded-full text-mut hover:bg-card hover:text-ink"
                    onClick={() => { setAi((a) => a.filter((_, j) => j !== i)); changed(); }}>
                    <Icon name="close" className="size-4" />
                  </button>
                )}
              </li>
            ))}
            {picked.map(({ d, item }, i) => (
              <li key={d.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <FoodImage slug={photos[ai.length + i]} alt="" sizes="56px" className="size-14 flex-none rounded-xl" />
                <span className="min-w-0 flex-1">
                  <b className="font-semibold">{d.n}</b>
                  <span className="block text-sm text-mut">{item.portion} · P {item.protein} · C {item.carbs} · F {item.fat} g</span>
                </span>
                <span className="whitespace-nowrap text-right font-semibold">{Math.round(item.kcalLow * mult)}<span className="block text-xs font-normal text-mut">kcal</span></span>
                <Stepper n={picks[d.id]} name={d.n} onStep={(by) => step(d.id, by)} />
              </li>
            ))}
          </ul>

          <div className="rounded-3xl bg-gradient-to-br from-btn to-deep p-5 text-white">
            <p className="font-display text-4xl font-bold tracking-tight">
              {t.kcalLow === t.kcalHigh ? t.kcalLow : `${t.kcalLow}–${t.kcalHigh}`}<span className="ml-1.5 text-xl font-semibold text-white/80">kcal</span>
            </p>
            <p className="text-white/85">{t.protein} g protein · {t.carbs} g carbs · {t.fat} g fat</p>
            <p className="mt-1 text-sm text-white/70">
              {onlyPicked ? "Worked out from the Indian food tables for home-cooked portions." : `Photo confidence: ${r.confidence}${r.note ? ` · ${r.note}` : ""}`}
            </p>
          </div>

          <div>
            <h3 className="mb-2 font-semibold">How much did you eat?</h3>
            <div role="group" aria-label="How much did you eat" className="flex flex-wrap gap-2">
              {PORTIONS.map((o) => (
                <button key={o.v} type="button" aria-pressed={o.v === mult} onClick={() => { setMult(o.v); changed(); }} className="chip">
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          {example ? (
            <p className="text-sm text-mut">This is a sample to show how results look, so it can&rsquo;t be added to your day.</p>
          ) : added ? (
            <p role="status">Added to today ({t.kcalMid} kcal). <Link href="/today" className="font-semibold text-leaf hover:underline">See today&rsquo;s total →</Link></p>
          ) : (
            <button type="button" className="btn" onClick={add}>Add {t.kcalMid} kcal to today</button>
          )}
        </>
      ) : (
        <p className="text-mut">Nothing yet. Search below and tap + for each dish on your plate.</p>
      )}

      {example ? null : <DishPicker dishes={dishes} picks={picks} onStep={step} hasAi={ai.length > 0} />}
      <p className="text-xs text-mut">Estimates can be off, especially for oil, ghee and portion size. An estimate, not medical advice.</p>
    </section>
  );
}

function Stepper({ n, name, onStep }: { n: number; name: string; onStep: (by: number) => void }) {
  return (
    <span className="flex flex-none items-center gap-1">
      <button type="button" aria-label={`One less ${name}`} className="grid size-11 place-items-center rounded-full border border-line hover:bg-card" onClick={() => onStep(-1)}>
        <Icon name="minus" className="size-4" />
      </button>
      <span className="w-5 text-center font-semibold" aria-live="polite">{n}</span>
      <button type="button" aria-label={`One more ${name}`} className="grid size-11 place-items-center rounded-full border border-line hover:bg-card" onClick={() => onStep(1)}>
        <Icon name="plus" className="size-4" />
      </button>
    </span>
  );
}

function DishPicker({ dishes, picks, onStep, hasAi }: { dishes: Dish[]; picks: Record<string, number>; onStep: (id: string, by: number) => void; hasAi: boolean }) {
  const [q, setQ] = useState("");
  const found = searchDishes(dishes, q);
  const shown = q ? found : found.slice(0, 12);
  return (
    <div className="grid gap-2 border-t border-line pt-4">
      <label htmlFor="dish-search" className="font-semibold">{hasAi ? "Missed something? Add a dish" : "Add a dish"}</label>
      <input id="dish-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: roti, dal, idli, biryani…"
        className="h-12 rounded-2xl border border-line bg-surface px-4" />
      <ul className="max-h-80 overflow-y-auto">
        {shown.map((d) => {
          const it = dishItem(d);
          return (
            <li key={d.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
              <span className="min-w-0 flex-1">
                <b className="font-medium">{d.n}</b>
                <span className="block text-sm text-mut">{d.unit} · {it.kcalLow} kcal · {it.protein} g protein</span>
              </span>
              <button type="button" aria-label={`Add ${d.n}`} className="grid size-11 flex-none place-items-center rounded-full bg-tint-leaf text-leaf hover:brightness-95"
                onClick={() => onStep(d.id, 1)}>
                {picks[d.id] ? <span className="font-semibold">+{picks[d.id]}</span> : <Icon name="plus" className="size-5" />}
              </button>
            </li>
          );
        })}
        {!shown.length ? <li className="py-2 text-mut">No dish by that name yet. Try a shorter word.</li> : null}
      </ul>
      {!q && found.length > shown.length ? <p className="text-sm text-mut">Search to see all {found.length} dishes.</p> : null}
    </div>
  );
}
