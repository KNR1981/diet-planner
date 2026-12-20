/**
 * One recipe: photo, calories, ingredients and steps.
 * id = a library recipe id, or "plan" with mi = the index of one of today's planned meals.
 */
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { brandGuide } from "@shared/brands";
import { targets } from "@shared/nutrition";
import { MEAL_TYPE_NAME, recipeById, recipeForPerson, recipeMeal } from "@shared/recipes";
import type { Meal } from "@shared/types";
import { BrandPicks } from "../../BrandPicks";
import { isVeg, recipeFor, toggleEaten } from "../../plan";
import { getDay, todayKey, updateDay, useStore } from "../../store";
import { Button, Photo, Pill, Row, T, VegMark } from "../../ui/kit";
import { font, useTheme } from "../../ui/theme";

export default function RecipeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id, mi } = useLocalSearchParams<{ id: string; mi?: string }>();
  const s = useStore();
  if (!s) return null;

  const p = s.profile;
  const date = todayKey();
  const day = getDay(s, date);
  const planIndex = id === "plan" ? Number(mi) : -1;
  const planMeal = planIndex >= 0 ? day.plan?.meals[planIndex] : undefined;
  const lib = planMeal ? recipeFor(planMeal) : recipeById(String(id));

  let meal: Meal | undefined = planMeal;
  if (!meal && lib) meal = p ? recipeForPerson(lib, p, targets(p)) : recipeMeal(lib);

  if (!meal) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, padding: 24, paddingTop: insets.top + 24, gap: 14 }}>
        <T kind="h2">This recipe isn&apos;t here any more</T>
        <Button label="Back" onPress={() => router.back()} />
      </View>
    );
  }

  const eaten = planMeal ? day.ate.includes(planIndex) : false;
  const scaled = !!p;
  const veg = lib ? isVeg(lib) : p?.diet !== "non";
  const kind = lib ? `${lib.w ? "World" : "Indian"} · ${planMeal ? planMeal.slot : MEAL_TYPE_NAME[lib.t]}` : meal.slot;

  const guide = brandGuide(meal.ingredients, p);

  const logIt = () => {
    if (planMeal) {
      toggleEaten(planIndex, date);
    } else {
      const m = meal!;
      updateDay(date, (d) => ({ ...d, food: [...d.food, { name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, src: "manual", photo: m.photo }] }));
      router.navigate("/");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View>
          <Photo slug={meal.photo} rounded={0} style={{ height: 300 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}
            style={{ position: "absolute", top: insets.top + 8, left: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="chevron-back" size={22} color="#1f1b16" />
          </Pressable>
          <Pressable accessibilityRole="link" accessibilityLabel={`Watch a recipe video for ${meal.name}`}
            onPress={() => Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(meal.name + " recipe")}`)}
            style={{ position: "absolute", bottom: 14, right: 16, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingLeft: 6, paddingRight: 16, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.94)" }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#e53935", alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="play" size={15} color="#fff" />
            </View>
            <Text style={{ fontFamily: font.textSemi, color: "#1f1b16" }}>Recipe video</Text>
          </Pressable>
        </View>

        <View style={{ padding: 18, gap: 10 }}>
          <Row gap={8}>
            <VegMark veg={veg} />
            <T kind="eyebrow" color={t.mut}>{kind} · {meal.timeMin} min</T>
          </Row>
          <T kind="h1">{meal.name}</T>
          <Row gap={8} wrap>
            <Pill label={`${meal.kcal} kcal`} bg={t.tintLeaf} color={t.leaf} />
            <Pill label={`${meal.protein} g protein`} bg={t.card} color={t.prot} />
            <Pill label={scaled ? "Scaled for you" : "One portion"} bg={t.card} color={t.mut} />
          </Row>

          <View style={{ backgroundColor: t.surface, borderRadius: 22, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16, paddingVertical: 6, marginTop: 8 }}>
            <T kind="h2" style={{ paddingVertical: 10 }}>Ingredients</T>
            {meal.ingredients.map((g, i) => (
              <Row key={i} style={{ justifyContent: "space-between", paddingVertical: 11, borderTopWidth: 1, borderTopColor: t.line }}>
                <T style={{ flex: 1, paddingRight: 12 }}>{g.item}</T>
                <T style={{ fontFamily: font.textBold }}>{g.qty}</T>
              </Row>
            ))}
          </View>

          <T kind="h2" style={{ marginTop: 12 }}>Steps</T>
          {meal.steps.map((st, i) => (
            <Row key={i} gap={12} style={{ alignItems: "flex-start" }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: t.tintLeaf, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontFamily: font.display, color: t.leaf }}>{i + 1}</Text>
              </View>
              <T style={{ flex: 1, paddingTop: 4 }}>{st}</T>
            </Row>
          ))}
          {guide ? <BrandPicks guide={guide} /> : null}
          <T kind="small" style={{ marginTop: 10 }}>Calories and macros are estimates, not medical advice.</T>
        </View>
      </ScrollView>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 12, paddingBottom: insets.bottom + 12, backgroundColor: t.bg, borderTopWidth: 1, borderTopColor: t.line }}>
        {p ? (
          <Button label={eaten ? "Eaten ✓  ·  Tap to undo" : `I ate this · ${meal.kcal} kcal`} kind={eaten ? "quiet" : "solid"} onPress={logIt} />
        ) : (
          <Button label="Scale it to my calories" onPress={() => router.push("/onboarding")} />
        )}
      </View>
    </View>
  );
}
