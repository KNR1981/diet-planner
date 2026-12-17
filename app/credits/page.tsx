import type { Metadata } from "next";
import Image from "next/image";
import { licenseUrl, PHOTOS } from "@/lib/photos";

export const metadata: Metadata = { title: "Credits · Diet planner" };

/** Free public books our recipes and nutrition figures follow. Recipes are written in our own words. */
const SOURCES = [
  { name: "Dietary Guidelines for Indians (2024)", by: "ICMR – National Institute of Nutrition", url: "https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI24thJune2024fin.pdf", use: "portion sizes, oil, salt and sugar limits" },
  { name: "Indian Food Composition Tables (2017)", by: "ICMR – National Institute of Nutrition", url: "https://www.nin.res.in/ebooks/IFCT2017.pdf", use: "calories, protein, carbs and fat" },
  { name: "Eat Right India recipe books", by: "FSSAI", url: "https://eatrightindia.gov.in/EatRightIndia/books.jsp", use: "ideas for millet, low-oil and high-protein dishes" },
  { name: "FoodData Central", by: "U.S. Department of Agriculture", url: "https://fdc.nal.usda.gov/", use: "nutrition for world ingredients" },
];

export default function CreditsPage() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Our sources</p>
        <h1 className="h1 mt-1.5">Recipe and nutrition sources</h1>
        <p className="mt-2 max-w-2xl text-mut">
          Our recipes follow these free public books. We wrote every recipe in our own words, and rounded the nutrition
          figures. They are estimates, not medical advice.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {SOURCES.map((s) => (
          <li key={s.url} className="card p-4 text-sm">
            <p className="font-semibold">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-leaf hover:underline">{s.name}</a>
            </p>
            <p className="text-mut">{s.by}</p>
            <p className="mt-1">Used for {s.use}</p>
          </li>
        ))}
      </ul>
      <div>
        <p className="eyebrow">Thank you</p>
        <h2 className="h1 mt-1.5">Photo credits</h2>
        <p className="mt-2 max-w-2xl text-mut">
          Our food photos come from Wikimedia Commons and Unsplash under free licences. We resized and recompressed
          each one to WebP; nothing else was changed. Thank you to the photographers below.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PHOTOS.map((p) => {
          const lic = licenseUrl(p.license);
          return (
            <li key={p.slug} className="card flex gap-4 p-3">
              <div className="relative size-20 flex-none overflow-hidden rounded-2xl">
                <Image src={p.src} alt={p.title} fill sizes="80px" className="object-cover" />
              </div>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">
                  <a href={p.page} target="_blank" rel="noopener noreferrer" className="break-words text-leaf hover:underline">{p.title}</a>
                </p>
                <p className="text-mut">by {p.artist}</p>
                <p>
                  {lic ? <a href={lic} target="_blank" rel="noopener noreferrer license" className="underline underline-offset-2">{p.license}</a> : p.license}
                  {" · "}used for <span className="text-mut">{p.slug.replace(/-/g, " ")}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
