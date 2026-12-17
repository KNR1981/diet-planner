import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LIB, recipeById, recipeId } from "@/lib/recipes";
import { RecipeView } from "./RecipeView";

export async function generateStaticParams() {
  return LIB.map((r) => ({ id: recipeId(r) }));
}

export async function generateMetadata({ params }: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const r = recipeById((await params).id);
  return { title: r ? `${r.n} · Diet planner` : "Recipe · Diet planner" };
}

// The URL's id is read inside Suspense, so one shared shell serves every recipe link.
export default function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  return (
    <Suspense fallback={<RecipeSkeleton />}>
      <Recipe params={params} />
    </Suspense>
  );
}

async function Recipe({ params }: { params: PageProps<"/recipes/[id]">["params"] }) {
  const { id } = await params;
  if (!recipeById(id)) notFound();
  return <RecipeView id={id} />;
}

function RecipeSkeleton() {
  return (
    <div className="grid gap-4" aria-hidden>
      <div className="aspect-[16/9] w-full animate-pulse rounded-3xl bg-card" />
      <div className="h-8 w-2/3 animate-pulse rounded-xl bg-card" />
      <div className="h-24 w-full animate-pulse rounded-2xl bg-card" />
    </div>
  );
}
