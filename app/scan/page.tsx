"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FoodImage } from "@/components/FoodImage";
import { Icon } from "@/components/Icon";
import { matchPhoto } from "@/lib/photos";
import { EXAMPLE_RESULT, PORTIONS, analyzeFoodPhoto, scanToEntry, scanTotals, type ScanResult } from "@/lib/scan";
import { todayKey, updateDay } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { useProfileOrRedirect } from "@/lib/useProfile";

export default function ScanPage() {
  const ctx = useProfileOrRedirect();
  if (!ctx) return <p className="py-16 text-center text-mut">Loading…</p>;
  return <Scan profile={ctx.profile} />;
}

type Status = "idle" | "checking" | "not_connected" | "not_food" | "failed";

function Scan({ profile: p }: { profile: Profile }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<{ r: ScanResult; example: boolean } | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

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
      setResult({ r: out.result, example: false });
      setStatus("idle");
    } else setStatus(out.error);
  };

  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Photo check</p>
        <h1 className="h1 mt-1.5">Scan your food</h1>
        <p className="mt-1 text-mut">Photograph your plate for an estimate of calories and protein.</p>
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

          {status === "not_connected" || status === "not_food" || status === "failed" ? (
            <div className="note" role="status">
              {status === "not_connected"
                ? "Photo checking needs the AI to be set up on the computer running the app. Until then, add food by hand on the Today tab."
                : status === "not_food"
                  ? "I couldn’t see any food in this photo. Try again from above, with the whole plate in view."
                  : "Something went wrong checking this photo. Try again, or add the food by hand."}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                <button type="button" className="font-semibold underline underline-offset-4" onClick={() => setResult({ r: EXAMPLE_RESULT, example: true })}>
                  See an example result
                </button>
                <Link href="/today" className="font-semibold underline underline-offset-4">Add food by hand</Link>
              </div>
            </div>
          ) : null}
        </section>

        {result ? <ResultCard key={result.example ? "ex" : "real"} r={result.r} example={result.example} diet={p.diet} /> : <EmptyResult />}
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
          Each item on the plate, its portion, a calorie range and protein, carbs and fat. Then you choose how much you ate and add it to today.
        </p>
      </div>
    </section>
  );
}

function ResultCard({ r, example, diet }: { r: ScanResult; example: boolean; diet: Profile["diet"] }) {
  const [mult, setMult] = useState(1);
  const [added, setAdded] = useState(false);
  const t = scanTotals(r, mult);
  const photos = r.items.map((x) => matchPhoto(x.name, diet));

  const add = () => {
    updateDay(todayKey(), (d) => {
      d.food.push(scanToEntry(r, mult, photos.find(Boolean) ?? null));
      return d;
    });
    setAdded(true);
  };

  return (
    <section className="card grid content-start gap-4 p-5" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <h2 className="h2">Result</h2>
        {example ? <span className="rounded-full bg-note px-3 py-1 text-sm font-semibold text-note-ink">Example only</span> : null}
      </div>

      {r.items.length ? (
        <>
          <ul>
            {r.items.map((x, i) => (
              <li key={i} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <FoodImage slug={photos[i]} alt="" sizes="56px" className="size-14 flex-none rounded-xl" />
                <span className="min-w-0 flex-1">
                  <b className="font-semibold">{x.name}</b>
                  <span className="block text-sm text-mut">{x.portion} · P {Math.round(x.protein)} · C {Math.round(x.carbs)} · F {Math.round(x.fat)} g</span>
                </span>
                <span className="whitespace-nowrap text-right font-semibold">{Math.round(x.kcalLow * mult)}–{Math.round(x.kcalHigh * mult)}<span className="block text-xs font-normal text-mut">kcal</span></span>
              </li>
            ))}
          </ul>

          <div className="rounded-3xl bg-gradient-to-br from-btn to-deep p-5 text-white">
            <p className="font-display text-4xl font-bold tracking-tight">{t.kcalLow}–{t.kcalHigh}<span className="ml-1.5 text-xl font-semibold text-white/80">kcal</span></p>
            <p className="text-white/85">{t.protein} g protein · {t.carbs} g carbs · {t.fat} g fat</p>
            <p className="mt-1 text-sm text-white/70">Confidence: {r.confidence}{r.note ? ` · ${r.note}` : ""}</p>
          </div>

          <div>
            <h3 className="mb-2 font-semibold">How much did you eat?</h3>
            <div role="group" aria-label="How much did you eat" className="flex flex-wrap gap-2">
              {PORTIONS.map((o) => (
                <button key={o.v} type="button" aria-pressed={o.v === mult} onClick={() => { setMult(o.v); setAdded(false); }}
                  className="chip">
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
          <p className="text-xs text-mut">Photo estimates can be off by a lot, especially for oil, ghee and portion depth. An estimate, not medical advice.</p>
        </>
      ) : (
        <p>{r.note || "No food found in this photo."}</p>
      )}
    </section>
  );
}
