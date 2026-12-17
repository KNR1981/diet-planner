"use client";

import type { Opt } from "@/lib/options";
import { FoodImage } from "./FoodImage";
import { Icon } from "./Icon";

interface GroupProps {
  options: Opt[];
  value: string | string[];
  onChange: (v: string) => void;
  multi?: boolean;
  label: string;
}

const isOn = (value: string | string[], v: string) => (Array.isArray(value) ? value.includes(v) : value === v);

function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`grid size-6 flex-none place-items-center rounded-full transition ${on ? "bg-btn text-btn-ink" : "border-2 border-line"}`}>
      {on ? <Icon name="check" className="size-3.5" strokeWidth={3} /> : null}
    </span>
  );
}

/**
 * Tap-to-select choices. Plain options are pills; options with a hint become
 * cards, so longer text never squeezes into a pill.
 */
export function ChipGroup({ options, value, onChange, label }: GroupProps) {
  const rich = options.some((o) => o.hint);
  if (!rich) {
    return (
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.v} type="button" aria-pressed={isOn(value, o.v)} onClick={() => onChange(o.v)} className="chip">
            {isOn(value, o.v) ? <Icon name="check" className="size-4" strokeWidth={3} /> : null}
            {o.l}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div role="group" aria-label={label} className="grid gap-2.5 sm:grid-cols-2">
      {options.map((o) => {
        const on = isOn(value, o.v);
        return (
          <button key={o.v} type="button" aria-pressed={on} onClick={() => onChange(o.v)}
            className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 bg-surface px-3.5 py-3 text-left transition ${on ? "border-btn shadow-soft" : "border-line hover:border-leaf"}`}>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">{o.l}</span>
              {o.hint ? <span className="block text-sm leading-snug text-mut">{o.hint}</span> : null}
            </span>
            <Tick on={on} />
          </button>
        );
      })}
    </div>
  );
}

/** Big tap-to-select tiles with a real food photo (or a tinted tile when there's no photo). */
export function PhotoChipGroup({ options, value, onChange, multi, label }: GroupProps) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {options.map((o) => {
        const on = isOn(value, o.v);
        return (
          <button key={o.v} type="button" aria-pressed={on} onClick={() => onChange(o.v)}
            className={`group relative overflow-hidden rounded-3xl text-left shadow-soft transition active:scale-[0.98] ${on ? "ring-[3px] ring-btn ring-offset-2 ring-offset-bg" : ""}`}>
            {o.photo ? (
              <FoodImage slug={o.photo} alt="" sizes="(min-width: 768px) 200px, 45vw"
                className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" />
            ) : (
              <div className="aspect-[4/3] w-full bg-gradient-to-br from-tint-grain to-tint-leaf" aria-hidden />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 pb-2.5 pt-10 text-white">
              <span className="block font-display text-[17px] font-semibold leading-tight">{o.l}</span>
              {o.hint ? <span className="block text-xs text-white/80">{o.hint}</span> : null}
            </div>
            <span aria-hidden
              className={`absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-full transition ${on ? "bg-btn text-btn-ink" : "bg-black/30 text-white/0 ring-2 ring-white/70"}`}>
              <Icon name="check" className="size-4" strokeWidth={3} />
            </span>
            <span className="sr-only">{multi ? (on ? "selected" : "not selected") : ""}</span>
          </button>
        );
      })}
    </div>
  );
}
