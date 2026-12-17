/** Recipe library: Indian and world recipes, filtered by diet, cooking time and origin. */
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { OPTS } from "@shared/options";
import { LIB, recipeId, type Recipe } from "@shared/recipes";
import type { Diet } from "@shared/types";
import { isVeg } from "../../plan";
import { useStore } from "../../store";
import { Chip, Photo, Pill, Row, Screen, T, VegMark } from "../../ui/kit";
import { font, useTheme } from "../../ui/theme";

const TIMES = [
  { v: "any", l: "Any time" }, { v: "easy", l: "Easy" }, { v: "medium", l: "Medium" }, { v: "long", l: "Takes time" },
] as const;
const ORIGINS = [{ v: "all", l: "All" }, { v: "indian", l: "Indian" }, { v: "world", l: "World" }] as const;

const effort = (m: number) => (m <= 20 ? "Easy" : m <= 40 ? "Medium" : "Takes time");
const fitsTime = (r: Recipe, v: string) => v === "any" || effort(r.m) === TIMES.find((x) => x.v === v)?.l;

export default function RecipesScreen() {
  const t = useTheme();
  const s = useStore();
  const [diet, setDiet] = useState<Diet>(s?.profile?.diet ?? "veg");
  const [time, setTime] = useState<string>("any");
  const [origin, setOrigin] = useState<string>("all");

  const list = LIB.filter((r) => r.ok.includes(diet) && fitsTime(r, time) && (origin === "all" || (origin === "world") === !!r.w));

  return (
    <Screen>
      <T kind="small" style={{ fontFamily: font.textSemi }}>{list.length} recipes match</T>
      <T kind="h1" style={{ marginTop: 2 }}>Recipes</T>

      <Filters>
        {OPTS.diet.map((o) => <Chip key={o.v} label={o.l} on={diet === o.v} onPress={() => setDiet(o.v as Diet)} />)}
      </Filters>
      <Filters>
        {TIMES.map((o) => <Chip key={o.v} label={o.l} on={time === o.v} onPress={() => setTime(o.v)} />)}
        <View style={{ width: 1, height: 26, backgroundColor: t.line, marginHorizontal: 2 }} />
        {ORIGINS.map((o) => <Chip key={o.v} label={o.l} on={origin === o.v} onPress={() => setOrigin(o.v)} />)}
      </Filters>

      <Row wrap gap={12} style={{ marginTop: 16, alignItems: "stretch" }}>
        {list.map((r) => (
          <Pressable key={r.n} accessibilityRole="button" accessibilityLabel={r.n}
            onPress={() => router.push({ pathname: "/recipe/[id]", params: { id: recipeId(r) } })}
            style={({ pressed }) => ({ width: "47.8%", borderRadius: 22, overflow: "hidden", backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.85 : 1 })}>
            <Photo slug={r.photo} rounded={0} style={{ height: 116 }} />
            <View style={{ padding: 12, gap: 6, flex: 1 }}>
              <Row gap={6}>
                <VegMark veg={isVeg(r)} />
                <T kind="eyebrow" color={t.mut}>{r.w ? "World" : "Indian"}</T>
              </Row>
              <T kind="h3" numberOfLines={2}>{r.n}</T>
              <Row gap={6} style={{ marginTop: "auto" }}>
                <T kind="small" style={{ fontFamily: font.textBold, color: t.ink }}>{r.m} min</T>
                <Pill label={effort(r.m)} bg={r.m <= 20 ? t.tintLeaf : t.card} color={r.m <= 20 ? t.leaf : t.grain} />
              </Row>
            </View>
          </Pressable>
        ))}
      </Row>
      {!list.length ? <T color={t.mut} style={{ marginTop: 20 }}>No recipes match these filters yet. Try another time or origin.</T> : null}
    </Screen>
  );
}

function Filters({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginHorizontal: -18 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 18, alignItems: "center" }}>
      {children}
    </ScrollView>
  );
}
