/**
 * Scales recipe quantities like "80 g", "1.5 cups", "3" or "60 g (2 phulkas)"
 * by a portion multiplier. Text without a leading number ("to taste",
 * "a handful") is left alone.
 */

const FRACTIONS: Record<number, string> = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };

function quarters(x: number): string {
  const q = Math.max(0.25, Math.round(x * 4) / 4);
  const whole = Math.floor(q);
  const frac = FRACTIONS[q - whole] ?? "";
  return whole === 0 ? frac : `${whole}${frac}`;
}

function scaleNumber(value: number, unit: string, f: number): string {
  const x = value * f;
  const u = unit.trim().toLowerCase();
  if (/^(g|ml)\b/.test(u)) {
    // Grams and millilitres: nearest 5 (nearest 1 for small amounts).
    return String(x < 20 ? Math.max(1, Math.round(x)) : Math.round(x / 5) * 5);
  }
  if (/^(cups?|tbsp|tsp)\b/.test(u)) return quarters(x);
  // Counts: eggs, slices, rotis, a medium apple.
  return String(Math.max(1, Math.round(x)));
}

function fixPlural(amount: string, rest: string): string {
  const many = amount !== "1" && !/^[¼½¾]$/.test(amount);
  if (many) return rest.replace(/^cup\b/, "cups");
  return rest.replace(/^cups\b/, "cup");
}

/**
 * Joins quantities of one grocery item from several meals. Adds them up when
 * they share a unit ("150 g" + "225 g" = "375 g"); otherwise lists them.
 */
export function combineQty(qtys: string[]): string {
  const parts = qtys.map((q) => q.trim()).filter(Boolean);
  if (parts.length < 2) return parts.join("");
  const parsed = parts.map((q) => q.match(/^(\d+(?:\.\d+)?)\s*((?:g|ml)(?: dry| cooked)?)$/));
  if (parsed.every(Boolean) && parsed.every((m) => m![2] === parsed[0]![2])) {
    const total = parsed.reduce((a, m) => a + Number(m![1]), 0);
    return `${Math.round(total)} ${parsed[0]![2]}`;
  }
  return parts.join(" + ");
}

/** Scales the leading number and any number inside brackets, e.g. "(2 phulkas)". */
export function scaleQty(qty: string, f: number): string {
  if (!Number.isFinite(f) || f <= 0 || Math.abs(f - 1) < 0.01) return qty;
  const m = qty.match(/^(\d+(?:\.\d+)?)(\s*)(.*)$/);
  if (!m) return qty;
  const [, n, space, rest] = m;
  const amount = scaleNumber(Number(n), rest, f);
  const tail = fixPlural(amount, rest).replace(/\((\d+(?:\.\d+)?)(\s+[^)]*)\)/g, (_, k: string, what: string) =>
    `(${Math.max(1, Math.round(Number(k) * f))}${what})`,
  );
  return `${amount}${space}${tail}`;
}
