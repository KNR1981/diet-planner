import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LIB, recipeById, recipeId } from "@/lib/recipes";
import { RecipeView } from "./RecipeView";

export async function generateStaticParams() {
  return LIB.map((r) => ({ id: recipeId(r) }));
}

export async function generateMetadata({ params }: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const r = recipeById((await params).id);
  return { title: r ? `${r.n} · Diet planner` : "Recipe · Diet planner" };
}

export default async function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  const { id } = await params;
  if (!recipeById(id)) notFound();
  return <RecipeView id={id} />;
}
