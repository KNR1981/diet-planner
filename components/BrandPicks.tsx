import { BRANDS_CHECKED, brandFacts, type BrandGuide, type BrandPick } from "@/lib/brands";

/** What to buy for this dish: named brands with their label figures. */
export function BrandPicks({ guide }: { guide: BrandGuide }) {
  return (
    <section className="card grid gap-4 p-4 sm:p-5">
      <div>
        <h2 className="h2">{guide.title}</h2>
        <p className="mt-1 text-sm text-mut">{guide.advice}</p>
      </div>
      <List title="Plain oats, for this recipe" items={guide.plain} />
      {guide.protein.length ? (
        <div>
          <List title="High-protein oats" items={guide.protein} />
          <p className="mt-2 text-sm text-mut">{guide.proteinNote}</p>
        </div>
      ) : null}
      <p className="note">{guide.limit}</p>
      <p className="text-xs text-mut">Figures are per 100 g, checked {BRANDS_CHECKED}. Labels change, so check the pack. No brand pays to be listed here.</p>
    </section>
  );
}

function List({ title, items }: { title: string; items: BrandPick[] }) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1">
        {items.map((b) => (
          <li key={b.brand + b.product} className="border-b border-line py-2 last:border-0">
            <span className="block"><b className="font-semibold">{b.brand}</b> {b.product}</span>
            <span className="block text-sm text-mut">{brandFacts(b)}. {b.note}.</span>
          </li>
        ))}
      </ul>
    </div>
  );
}