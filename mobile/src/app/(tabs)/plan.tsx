/** Meal plan: today's meals as photo cards, with Swap and the full recipe. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { targets } from "@shared/nutrition";
import type { DayLog, Profile } from "@shared/types";
import { dayNumber, makeTodayPlan, sum, swapTodayMeal } from "../../plan";
import { getDay, todayKey, useStore } from "../../store";
import { Button, Card, Note, Photo, Pill, Row, Screen, T } from "../../ui/kit";
import { font, useTheme } from "../../ui/theme";

export default function PlanScreen() {
  const s = useStore();
  if (!s?.profile) return null;
  return <Plan p={s.profile} day={getDay(s, todayKey())} />;
}

function Plan({ p, day }: { p: Profile; day: DayLog }) {
  const t = useTheme();
  const tg = targets(p);
  const meals = day.plan?.meals ?? [];
  const kcal = sum(meals, "kcal");
  const protein = sum(meals, "protein");

  return (
    <Screen>
      <T kind="small" style={{ fontFamily: font.textSemi }}>Day {dayNumber(p)} of {p.days}</T>
      <T kind="h1" style={{ marginTop: 2 }}>Meal plan</T>

      {!meals.length ? (
        <Card style={{ marginTop: 18, gap: 8 }}>
          <T kind="h2">No plan for today yet</T>
          <T color={t.mut}>We pick recipes that fit {tg.kcal.toLocaleString("en-IN")} kcal and {tg.protein} g protein, from the foods you like.</T>
          <Button label="Make today's plan" onPress={() => makeTodayPlan(p)} style={{ marginTop: 8 }} />
        </Card>
      ) : (
        <>
          <Row gap={8} wrap style={{ marginTop: 12 }}>
            <Pill label={`${kcal.toLocaleString("en-IN")} / ${tg.kcal.toLocaleString("en-IN")} kcal`} bg={t.tintLeaf} color={t.leaf} />
            <Pill label={`${protein} g protein`} bg={t.card} color={t.prot} />
          </Row>
          {day.plan?.tip ? (
            <View style={{ marginTop: 14, padding: 14, borderRadius: 18, backgroundColor: t.card, flexDirection: "row", gap: 10 }}>
              <Ionicons name="bulb-outline" size={18} color={t.grain} style={{ marginTop: 2 }} />
              <T style={{ flex: 1 }}>{day.plan.tip}</T>
            </View>
          ) : null}

          <View style={{ gap: 16, marginTop: 16 }}>
            {meals.map((m, i) => (
              <Card key={`${i}-${m.name}`} style={{ padding: 0, overflow: "hidden" }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Open ${m.name}`}
                  onPress={() => router.push({ pathname: "/recipe/[id]", params: { id: "plan", mi: String(i) } })}>
                  <Photo slug={m.photo} rounded={0} style={{ height: 180 }} />
                  <View style={{ position: "absolute", top: 12, left: 12 }}>
                    <Pill label={m.slot} bg="rgba(20,17,13,0.78)" color="#fff" />
                  </View>
                  {day.ate.includes(i) ? (
                    <View style={{ position: "absolute", top: 12, right: 12 }}>
                      <Pill label="Eaten" bg={t.leaf} color={t.btnInk} />
                    </View>
                  ) : null}
                </Pressable>
                <View style={{ padding: 16, gap: 6 }}>
                  <T kind="h2">{m.name}</T>
                  <T kind="small">{m.kcal} kcal · {m.protein} g protein · {m.carbs} g carbs · {m.fat} g fat · {m.timeMin} min</T>
                  <Row gap={10} style={{ marginTop: 8 }}>
                    <Button kind="quiet" label="Swap" onPress={() => swapTodayMeal(p, i)} style={{ flex: 1, minHeight: 46 }} />
                    <Button label="Recipe" onPress={() => router.push({ pathname: "/recipe/[id]", params: { id: "plan", mi: String(i) } })} style={{ flex: 1, minHeight: 46 }} />
                  </Row>
                </View>
              </Card>
            ))}
          </View>

          <Pressable accessibilityRole="button" onPress={() => makeTodayPlan(p)} style={{ alignSelf: "center", marginTop: 18, minHeight: 44, justifyContent: "center" }}>
            <Text style={{ fontFamily: font.textBold, color: t.leaf }}>Make a fresh plan for today</Text>
          </Pressable>
        </>
      )}
      <Note />
    </Screen>
  );
}
