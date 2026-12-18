/** Today: calories left, protein, today's meals with a tick for each, and a workout link. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { targets } from "@shared/nutrition";
import { label } from "@shared/options";
import type { DayLog, Profile } from "@shared/types";
import { dayNumber, makeTodayPlan, sum, toggleEaten } from "../../plan";
import { getDay, todayKey, useStore } from "../../store";
import { Button, Card, Note, Photo, Row, Screen, T } from "../../ui/kit";
import { font, useTheme } from "../../ui/theme";
import { WeightCard } from "../../WeightCard";

export default function TodayScreen() {
  const s = useStore();
  if (!s?.profile) return null;
  const date = todayKey();
  return <Today p={s.profile} day={getDay(s, date)} days={s.days} date={date} />;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Today({ p, day, days, date }: { p: Profile; day: DayLog; days: Record<string, DayLog>; date: string }) {
  const t = useTheme();
  const tg = targets(p);
  const eaten = sum(day.food, "kcal");
  const protein = sum(day.food, "protein");
  const burned = sum(day.moves, "kcal");
  const left = tg.kcal + burned - eaten;
  const n = dayNumber(p);
  const total = Number(p.days) || 30;

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>
          <T kind="small" style={{ fontFamily: font.textSemi }}>Day {n} of {total} · {label("diet", p.diet)}</T>
          <T kind="h1" style={{ marginTop: 2 }}>{greeting()}</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="My account" onPress={() => router.push("/account")}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: t.tintLeaf, alignItems: "center", justifyContent: "center", marginRight: 8, opacity: pressed ? 0.7 : 1 })}>
          <Ionicons name="person-outline" size={21} color={t.leaf} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit my setup" onPress={() => router.push("/onboarding")}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: t.tintLeaf, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
          <Ionicons name="settings-outline" size={21} color={t.leaf} />
        </Pressable>
      </Row>
      <T kind="small" style={{ marginTop: 4 }}>
        {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
      </T>

      <View style={{ backgroundColor: t.deep, borderRadius: 28, padding: 20, marginTop: 18 }}>
        <View style={{ alignItems: "center" }}>
          <Ring share={Math.min(1, eaten / Math.max(1, tg.kcal + burned))} over={left < 0} />
          <View style={{ position: "absolute", top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: font.displayHeavy, fontSize: 36, color: t.onDeep }}>{Math.abs(left).toLocaleString("en-IN")}</Text>
            <Text style={{ fontFamily: font.textMedium, fontSize: 13, color: t.onDeepMut }}>{left < 0 ? "kcal over" : "kcal left"}</Text>
          </View>
        </View>
        <Row style={{ justifyContent: "space-between", marginTop: 18 }}>
          <Text style={{ fontFamily: font.textMedium, color: t.onDeepMut }}>Protein</Text>
          <Text style={{ fontFamily: font.display, color: t.onDeep }}>{Math.round(protein)} / {tg.protein} g</Text>
        </Row>
        <Bar share={protein / tg.protein} colour={t.grain} />
        <Row gap={10} style={{ marginTop: 14 }}>
          <Tile big={eaten} small="kcal eaten" />
          <Tile big={burned} small="kcal burned" />
        </Row>
        <Text style={{ fontFamily: font.textMedium, fontSize: 12, color: t.onDeepMut, marginTop: 14 }}>Plan progress · {Math.round((n / total) * 100)}%</Text>
        <Bar share={n / total} colour={t.onDeep} />
      </View>

      <Meals p={p} day={day} />

      <Pressable accessibilityRole="button" onPress={() => router.push("/workout")}
        style={({ pressed }) => ({ marginTop: 18, opacity: pressed ? 0.85 : 1 })}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: t.tintLeaf, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="barbell" size={22} color={t.leaf} />
          </View>
          <View style={{ flex: 1 }}>
            <T kind="h3">{day.moves.length ? `${day.moves.length} workout${day.moves.length > 1 ? "s" : ""} today` : "Add a workout"}</T>
            <T kind="small">{burned ? `${burned} kcal burned, added to your day` : "A 30 min brisk walk burns about 100 kcal"}</T>
          </View>
          <Ionicons name="chevron-forward" size={20} color={t.mut} />
        </Card>
      </Pressable>
      <WeightCard key={date} p={p} days={days} date={date} />
      <Note />
    </Screen>
  );
}

function Ring({ share, over }: { share: number; over: boolean }) {
  const t = useTheme();
  const R = 74, C = 2 * Math.PI * R;
  return (
    <Svg width={180} height={180} viewBox="0 0 180 180" accessibilityElementsHidden>
      <Circle cx={90} cy={90} r={R} stroke={t.ring} strokeWidth={13} fill="none" />
      {share > 0 ? (
        <Circle cx={90} cy={90} r={R} stroke={over ? t.prot : t.grain} strokeWidth={13} fill="none" strokeLinecap="round"
          strokeDasharray={`${share * C} ${C}`} transform="rotate(-90 90 90)" />
      ) : null}
    </Svg>
  );
}

function Bar({ share, colour }: { share: number; colour: string }) {
  const t = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: t.ring, marginTop: 8, overflow: "hidden" }}>
      <View style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%`, height: "100%", borderRadius: 4, backgroundColor: colour }} />
    </View>
  );
}

function Tile({ big, small }: { big: number; small: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.ring, borderRadius: 18, padding: 14 }}>
      <Text style={{ fontFamily: font.display, fontSize: 22, color: t.onDeep }}>{Math.round(big).toLocaleString("en-IN")}</Text>
      <Text style={{ fontFamily: font.text, fontSize: 13, color: t.onDeepMut }}>{small}</Text>
    </View>
  );
}

function Meals({ p, day }: { p: Profile; day: DayLog }) {
  const t = useTheme();
  const meals = day.plan?.meals ?? [];
  if (!meals.length) {
    return (
      <Card style={{ marginTop: 18, padding: 0, overflow: "hidden" }}>
        <Row gap={2}>
          {["moong-chilla", "shakshuka", "palak-paneer"].map((s) => <Photo key={s} slug={s} rounded={0} style={{ flex: 1, height: 96 }} />)}
        </Row>
        <View style={{ padding: 18, gap: 6 }}>
          <T kind="h2">Plan today&apos;s meals</T>
          <T color={t.mut}>Breakfast to dinner, built around your calories and the foods you picked.</T>
          <Button label="Make today's plan" onPress={() => makeTodayPlan(p)} style={{ marginTop: 10 }} />
        </View>
      </Card>
    );
  }
  return (
    <View style={{ marginTop: 22, gap: 10 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T kind="h2">Today&apos;s meals</T>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push("/plan")}>
          <Text style={{ fontFamily: font.textBold, color: t.leaf }}>Full plan</Text>
        </Pressable>
      </Row>
      {meals.map((m, i) => {
        const done = day.ate.includes(i);
        return (
          <Pressable key={i} accessibilityRole="button" onPress={() => router.push({ pathname: "/recipe/[id]", params: { id: "plan", mi: String(i) } })}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 22, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.85 : 1 })}>
            <Photo slug={m.photo} style={{ width: 66, height: 66 }} />
            <View style={{ flex: 1 }}>
              <T kind="eyebrow" color={t.grain}>{m.slot}</T>
              <T kind="h3" numberOfLines={2} style={done ? { textDecorationLine: "line-through", color: t.mut } : undefined}>{m.name}</T>
              <T kind="small">{m.kcal} kcal · {m.protein} g protein</T>
            </View>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`Mark ${m.name} as eaten`}
              hitSlop={6} onPress={() => toggleEaten(i)}
              style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: done ? t.leaf : t.line, backgroundColor: done ? t.leaf : "transparent", alignItems: "center", justifyContent: "center" }}>
              {done ? <Ionicons name="checkmark" size={22} color={t.btnInk} /> : null}
            </Pressable>
          </Pressable>
        );
      })}
    </View>
  );
}
