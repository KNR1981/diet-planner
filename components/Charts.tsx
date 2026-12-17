import type { Plate } from "@/lib/types";

/** Dash length and offset for each donut segment, computed up front (no mutation during render). */
export function donutSegments(values: number[], circumference: number) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const lens = values.map((v) => (v / total) * circumference);
  return lens.map((len, i) => ({ len, off: lens.slice(0, i).reduce((a, b) => a + b, 0) }));
}

/** Harvard plate donut: veg & fruit / whole grains / protein. */
export function PlateChart({ plate, size = 88 }: { plate: Plate; size?: number }) {
  const s = plate.veg + plate.grain + plate.protein || 100;
  const C = 2 * Math.PI * 30;
  const pct = (x: number) => Math.round((x / s) * 100);
  const colours = ["var(--leaf)", "var(--grain)", "var(--prot)"];
  const segs = donutSegments([plate.veg, plate.grain, plate.protein], C);
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" className="flex-none" role="img"
      aria-label={`Plate: ${pct(plate.veg)}% vegetables and fruit, ${pct(plate.grain)}% grains, ${pct(plate.protein)}% protein`}>
      <circle r="30" cx="40" cy="40" fill="none" stroke="var(--card)" strokeWidth="16" />
      {segs.map(({ len, off }, i) => (
        <circle key={colours[i]} r="30" cx="40" cy="40" fill="none" stroke={colours[i]} strokeWidth="16"
          strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 40 40)" />
      ))}
    </svg>
  );
}

export function PlateKey({ plate }: { plate?: Plate }) {
  const s = plate ? plate.veg + plate.grain + plate.protein || 100 : 0;
  const items: [string, string, number | undefined][] = [
    ["var(--leaf)", "Vegetables & fruit", plate?.veg],
    ["var(--grain)", "Whole grains", plate?.grain],
    ["var(--prot)", "Protein", plate?.protein],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-mut">
      {items.map(([c, l, v]) => (
        <li key={l} className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full" style={{ background: c }} />
          {l}{plate && v !== undefined ? ` ${Math.round((v / s) * 100)}%` : ""}
        </li>
      ))}
    </ul>
  );
}

/** Calories-left ring. */
export function CalorieRing({ eaten, target }: { eaten: number; target: number }) {
  const C = 2 * Math.PI * 84;
  const left = target - eaten;
  const frac = target > 0 ? Math.min(1, eaten / target) : 0;
  return (
    <svg viewBox="0 0 200 200" className="w-full" role="img"
      aria-label={`${Math.round(eaten)} of ${target} kcal eaten today`}>
      <defs>
        <linearGradient id="ring-ok" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--grain)" />
          <stop offset="100%" stopColor="var(--leaf)" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="84" fill="none" stroke="var(--card)" strokeWidth="16" />
      {frac > 0 ? (
        <circle cx="100" cy="100" r="84" fill="none" stroke={left < 0 ? "var(--prot)" : "url(#ring-ok)"} strokeWidth="16"
          strokeLinecap="round" transform="rotate(-90 100 100)" strokeDasharray={`${frac * C} ${C}`} />
      ) : null}
      <text x="100" y="104" textAnchor="middle" fill="var(--ink)" className="font-display" fontSize="46" fontWeight="700">
        {Math.abs(Math.round(left))}
      </text>
      <text x="100" y="130" textAnchor="middle" fill="var(--mut)" fontSize="14" fontWeight="500">
        {left >= 0 ? "kcal left today" : "kcal over target"}
      </text>
    </svg>
  );
}

export function Bar({ value, max, colour }: { value: number; max: number; colour: string }) {
  return (
    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface/80">
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%`, background: colour }} />
    </div>
  );
}
