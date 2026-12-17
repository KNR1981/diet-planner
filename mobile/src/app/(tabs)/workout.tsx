/** Workout: pick an activity and minutes; the burn is counted at your weight and added to today. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ACTIVITIES, cleanMinutes, MINUTE_CHOICES } from "@shared/activities";
import { workoutBurn } from "@shared/nutrition";
import type { Profile } from "@shared/types";
import { getDay, todayKey, updateDay, useStore } from "../../store";
import { Button, Card, Chip, Row, Screen, T } from "../../ui/kit";
import { font, useTheme } from "../../ui/theme";

export default function WorkoutScreen() {
  const s = useStore();
  if (!s?.profile) return null;
  return <Workout p={s.profile} moves={getDay(s, todayKey()).moves} />;
}

function Workout({ p, moves }: { p: Profile; moves: { name: string; min: number; kcal: number }[] }) {
  const t = useTheme();
  const [act, setAct] = useState(ACTIVITIES[0].id);
  const [min, setMin] = useState(30);
  const [typed, setTyped] = useState("");
  const a = ACTIVITIES.find((x) => x.id === act) ?? ACTIVITIES[0];
  const minutes = typed ? cleanMinutes(typed) : min;
  const kcal = workoutBurn(a.met, p.w, minutes);

  const log = () => {
    if (!minutes) return;
    updateDay(todayKey(), (d) => ({ ...d, moves: [...d.moves, { name: a.name, min: minutes, kcal }] }));
    setTyped("");
  };
  const remove = (i: number) => updateDay(todayKey(), (d) => ({ ...d, moves: d.moves.filter((_, j) => j !== i) }));

  return (
    <Screen>
      <T kind="small" style={{ fontFamily: font.textSemi }}>Counted at your weight, {p.w} kg</T>
      <T kind="h1" style={{ marginTop: 2 }}>Add a workout</T>
      <T color={t.mut} style={{ marginTop: 4 }}>Pick what you did and for how long.</T>

      <Card style={{ marginTop: 16, gap: 12 }}>
        <T kind="h3">Activity</T>
        <Row wrap gap={8}>
          {ACTIVITIES.map((x) => {
            const on = x.id === act;
            return (
              <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setAct(x.id)}
                style={({ pressed }) => ({ width: "31.5%", minHeight: 66, padding: 10, borderRadius: 16, backgroundColor: on ? t.ink : t.bg, borderWidth: 1, borderColor: on ? t.ink : t.line, opacity: pressed ? 0.85 : 1 })}>
                <Text style={{ fontFamily: font.textBold, fontSize: 13.5, color: on ? t.bg : t.ink }}>{x.name}</Text>
                <Text style={{ fontFamily: font.text, fontSize: 11.5, color: on ? t.bg : t.mut, opacity: on ? 0.75 : 1, marginTop: 2 }}>{x.hint}</Text>
              </Pressable>
            );
          })}
        </Row>
        <T kind="h3" style={{ marginTop: 6 }}>Minutes</T>
        <Row wrap gap={8}>
          {MINUTE_CHOICES.map((m) => <Chip key={m} label={String(m)} on={!typed && min === m} onPress={() => { setMin(m); setTyped(""); }} />)}
        </Row>
        <TextInput
          accessibilityLabel="Or type minutes"
          value={typed}
          onChangeText={(v) => setTyped(v.replace(/[^0-9]/g, ""))}
          placeholder="Or type minutes"
          placeholderTextColor={t.mut}
          keyboardType="number-pad"
          maxLength={3}
          style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: t.line, paddingHorizontal: 14, fontFamily: font.text, fontSize: 15, color: t.ink }}
        />
      </Card>

      <View style={{ marginTop: 16, backgroundColor: t.deep, borderRadius: 24, padding: 18, gap: 4 }}>
        <Text style={{ fontFamily: font.textMedium, color: t.onDeepMut }}>{a.name} · {minutes || 0} min</Text>
        <Row gap={8} style={{ alignItems: "flex-end" }}>
          <Text style={{ fontFamily: font.displayHeavy, fontSize: 40, color: t.onDeep }}>{kcal}</Text>
          <Text style={{ fontFamily: font.textMedium, color: t.onDeepMut, marginBottom: 8 }}>kcal burned</Text>
        </Row>
        <Text style={{ fontFamily: font.text, fontSize: 13, color: t.onDeepMut }}>Added to today&apos;s calories, so you can eat a little more.</Text>
        <Button label="Log this workout" onPress={log} disabled={!minutes} style={{ marginTop: 12 }} />
      </View>

      {moves.length ? (
        <View style={{ marginTop: 22, gap: 10 }}>
          <T kind="h2">Logged today</T>
          {moves.map((m, i) => (
            <Card key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.tintLeaf, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="barbell" size={19} color={t.leaf} />
              </View>
              <View style={{ flex: 1 }}>
                <T kind="h3">{m.name}</T>
                <T kind="small">{m.min} min · {m.kcal} kcal</T>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} hitSlop={8} onPress={() => remove(i)}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="trash-outline" size={20} color={t.mut} />
              </Pressable>
            </Card>
          ))}
        </View>
      ) : null}
      <T kind="small" style={{ marginTop: 18 }}>Burn is an estimate from standard activity values (METs).</T>
    </Screen>
  );
}
