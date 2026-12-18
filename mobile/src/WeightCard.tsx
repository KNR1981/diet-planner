/** Phone version of components/WeightCard.tsx: weigh-in, trend and the learned daily burn. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import { learnBurn, MIN_LOGGED_DAYS, MIN_SPAN_DAYS, MIN_WEIGH_INS, WINDOW_DAYS } from "@shared/adapt";
import { LIMITS, targets } from "@shared/nutrition";
import type { DayLog, Profile } from "@shared/types";
import { update, updateDay } from "./store";
import { Button, Card, Row, T } from "./ui/kit";
import { font, useTheme } from "./ui/theme";

const kg = (n: number) => `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;
const n0 = (n: number) => n.toLocaleString("en-IN");
const fmtDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function WeightCard({ p, days, date }: { p: Profile; days: Record<string, DayLog>; date: string }) {
  const t = useTheme();
  const todayKg = days[date]?.weight;
  const [value, setValue] = useState(todayKg ? String(todayKg) : "");
  const [editing, setEditing] = useState(!todayKg);
  const [error, setError] = useState<string | null>(null);
  const r = learnBurn(p, days, date);

  const save = () => {
    const n = Math.round(Number(value.replace(",", ".")) * 10) / 10;
    if (!(n >= LIMITS.weightKg.min && n <= LIMITS.weightKg.max)) return setError(`Enter your weight in kg (${LIMITS.weightKg.min}–${LIMITS.weightKg.max}).`);
    setError(null);
    updateDay(date, (d) => ({ ...d, weight: n }));
    setEditing(false);
  };
  const apply = () => {
    if (r.status !== "ready") return;
    const w = Math.min(LIMITS.weightKg.max, Math.max(LIMITS.weightKg.min, r.trendKg));
    update((s) => (s.profile ? { ...s, profile: { ...s.profile, burnFactor: r.factor, burnAt: date, w } } : s));
  };
  const reset = () => update((s) => (s.profile ? { ...s, profile: { ...s.profile, burnFactor: undefined, burnAt: undefined } } : s));

  return (
    <Card style={{ marginTop: 18, gap: 14 }}>
      <View>
        <T kind="h2">Weight</T>
        <T kind="small">Weigh in mornings, before breakfast</T>
      </View>

      {editing ? (
        <View style={{ gap: 6 }}>
          <Row gap={10}>
            <TextInput accessibilityLabel="Today's weight in kg" value={value} onChangeText={setValue} placeholder={String(p.w)} placeholderTextColor={t.mut}
              keyboardType="decimal-pad" returnKeyType="done" onSubmitEditing={save}
              style={{ flex: 1, minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, paddingHorizontal: 14, fontFamily: font.text, fontSize: 17, color: t.ink }} />
            <Button label="Save" onPress={save} />
          </Row>
          {error ? <T color={t.prot}>{error}</T> : null}
        </View>
      ) : (
        <Row style={{ justifyContent: "space-between", backgroundColor: t.tintLeaf, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }}>
          <Row gap={8}>
            <Ionicons name="checkmark-circle" size={20} color={t.leaf} />
            <Text style={{ fontFamily: font.textSemi, color: t.leaf, fontSize: 16 }}>{kg(todayKg!)} today</Text>
          </Row>
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setEditing(true)}>
            <Text style={{ fontFamily: font.textSemi, color: t.leaf }}>Change</Text>
          </Pressable>
        </Row>
      )}

      <Trend days={days} date={date} />

      <View style={{ backgroundColor: t.card, borderRadius: 18, padding: 14, gap: 6 }}>
        <Row gap={8}>
          <Ionicons name="flame" size={18} color={t.grain} />
          <T kind="h3">Your real daily burn</T>
        </Row>
        {r.status === "need-data" ? (
          <>
            <T kind="small">
              The formula guesses {n0(targets({ ...p, burnFactor: undefined }).tdee)} kcal, but bodies differ by up to 20%. After two weeks of weigh-ins and food logs, the app works out yours.
            </T>
            <Step done={r.weighIns >= MIN_WEIGH_INS} label={`Weigh-ins: ${Math.min(r.weighIns, MIN_WEIGH_INS)} of ${MIN_WEIGH_INS}`} />
            <Step done={r.spanDays >= MIN_SPAN_DAYS} label={`Days between first and last: ${Math.min(r.spanDays, MIN_SPAN_DAYS)} of ${MIN_SPAN_DAYS}`} />
            <Step done={r.loggedDays >= MIN_LOGGED_DAYS} label={`Days with all food logged: ${Math.min(r.loggedDays, MIN_LOGGED_DAYS)} of ${MIN_LOGGED_DAYS}`} />
            <T style={{ fontFamily: font.textSemi, marginTop: 4 }}>Next: {r.next}</T>
          </>
        ) : (
          <>
            <T>
              About <Text style={{ fontFamily: font.textBold }}>{n0(r.worthUpdating ? r.learnedBurn : r.currentBurn)} kcal</Text> a day, not counting workouts.
              <Text style={{ color: t.mut }}> The formula guessed {n0(r.formulaBurn)}.</Text>
            </T>
            <T kind="small">
              From {r.loggedDays} logged days: you ate about {n0(r.avgEaten)} kcal a day and your weight
              {r.ratePerWeek < -0.05 ? ` went down ${kg(-r.ratePerWeek)} a week` : r.ratePerWeek > 0.05 ? ` went up ${kg(r.ratePerWeek)} a week` : " held steady"}.
            </T>
            {r.tooFast ? <T color={t.prot}>You&apos;re losing more than 1% of your weight a week. That&apos;s faster than is safe to keep up: eat a little more, and see a doctor if it continues.</T> : null}
            {r.unusual ? <T kind="small" color={t.ink}>This is far from the formula, which often means some meals weren&apos;t logged. Log everything for another week to be sure.</T> : null}
            {r.worthUpdating ? (
              <>
                <T kind="small" color={t.ink}>
                  Updating sets your daily target to {n0(targets({ ...p, burnFactor: r.factor, w: r.trendKg }).kcal)} kcal (now {n0(targets(p).kcal)}) and your weight to {kg(r.trendKg)}. The safe minimum and the 500 kcal limit still apply.
                </T>
                <Button label="Update my targets" onPress={apply} style={{ marginTop: 6 }} />
              </>
            ) : (
              <T color={t.leaf} style={{ fontFamily: font.textSemi }}>Your targets already match how your body is responding.</T>
            )}
          </>
        )}
        {p.burnFactor && p.burnFactor !== 1 ? (
          <Pressable accessibilityRole="button" onPress={reset} hitSlop={8} style={{ marginTop: 6 }}>
            <T kind="small">Using your learned burn since {p.burnAt ? fmtDate(p.burnAt) : "earlier"}. <Text style={{ textDecorationLine: "underline", fontFamily: font.textSemi }}>Go back to the formula</Text></T>
          </Pressable>
        ) : null}
      </View>
    </Card>
  );
}

function Step({ done, label }: { done: boolean; label: string }) {
  const t = useTheme();
  return (
    <Row gap={8} style={{ marginTop: 2 }}>
      <View accessibilityElementsHidden style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: done ? t.leaf : t.line, backgroundColor: done ? t.leaf : "transparent", alignItems: "center", justifyContent: "center" }}>
        {done ? <Ionicons name="checkmark" size={13} color={t.btnInk} /> : null}
      </View>
      <T kind="small" color={done ? t.mut : t.ink}>{label}{done ? " (done)" : ""}</T>
    </Row>
  );
}

function Trend({ days, date }: { days: Record<string, DayLog>; date: string }) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const end = Date.parse(`${date}T00:00:00Z`);
  const pts = Object.values(days)
    .filter((d) => d.weight && end - Date.parse(`${d.date}T00:00:00Z`) < WINDOW_DAYS * 864e5)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ x: Date.parse(`${d.date}T00:00:00Z`) / 864e5, y: d.weight!, date: d.date }));
  if (pts.length < 2) return null;
  const lo = Math.min(...pts.map((p) => p.y)) - 0.5, hi = Math.max(...pts.map((p) => p.y)) + 0.5;
  const H = 70, x0 = pts[0].x, x1 = Math.max(pts.at(-1)!.x, x0 + 1);
  const X = (x: number) => ((x - x0) / (x1 - x0)) * (w - 12) + 6;
  const Y = (y: number) => H - 6 - ((y - lo) / (hi - lo)) * (H - 12);
  const first = pts[0], last = pts.at(-1)!;
  const change = Math.round((last.y - first.y) * 10) / 10;
  return (
    <View accessible accessibilityLabel={`Weight from ${kg(first.y)} on ${fmtDate(first.date)} to ${kg(last.y)} on ${fmtDate(last.date)}`}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <Svg width={w} height={H}>
          <Polyline points={pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")} fill="none" stroke={t.leaf} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      ) : <View style={{ height: H }} />}
      <Row style={{ justifyContent: "space-between", marginTop: 4 }}>
        <T kind="small">{fmtDate(first.date)}: {kg(first.y)}</T>
        <T kind="small">{change === 0 ? "No change" : `${change > 0 ? "+" : "−"}${kg(Math.abs(change))}`}</T>
        <T kind="small">{kg(last.y)}</T>
      </Row>
    </View>
  );
}
