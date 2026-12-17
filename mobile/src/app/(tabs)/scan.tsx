/** Scan: photograph a plate (or pick the dishes), fix the list, and add it to today. */
import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { dishItem, dishesFor, searchDishes, type Dish } from "@shared/dishes";
import {
  EMPTY_RESULT, PORTIONS, SCAN_MAX_PX, SCAN_MESSAGES, requestScan, scanToEntry, scanTotals, type ScanError, type ScanResult,
} from "@shared/scan";
import type { Diet } from "@shared/types";
import { todayKey, updateDay, useStore } from "../../store";
import { Button, Card, Chip, Note, Photo, Row, Screen, T } from "../../ui/kit";
import { font, useTheme } from "../../ui/theme";

/**
 * The photo check runs on the laptop's web app (it keeps the AI key). In
 * development the phone loads this app from that laptop, so its address is
 * the Expo host with the web app's port.
 */
function apiBase(): string | null {
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host ? `http://${host}:3000` : null;
}

type Status = "idle" | "checking" | ScanError;
type PickerOptions = Parameters<typeof ImagePicker.launchCameraAsync>[0];

export default function ScanScreen() {
  const t = useTheme();
  const diet = useStore()?.profile?.diet ?? "veg";
  const [uri, setUri] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<{ r: ScanResult; id: number } | null>(null);
  const show = (r: ScanResult) => setResult({ r, id: Date.now() });

  const pick = async (from: "camera" | "gallery") => {
    const perm = from === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const opts: PickerOptions = { mediaTypes: ["images"], quality: 1 };
    const res = from === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    setUri(res.assets[0].uri);
    setResult(null);
    check(res.assets[0]);
  };

  const fail = (e: ScanError) => {
    setStatus(e);
    show(EMPTY_RESULT); // always let them pick the dishes by hand
  };

  const check = async (a: ImagePicker.ImagePickerAsset) => {
    const base = apiBase();
    if (!base) return fail("not_connected");
    setStatus("checking");
    try {
      const w = a.width || SCAN_MAX_PX, h = a.height || SCAN_MAX_PX;
      const k = Math.min(1, SCAN_MAX_PX / Math.max(w, h));
      const ctx = ImageManipulator.manipulate(a.uri);
      if (k < 1) ctx.resize({ width: Math.round(w * k) });
      const img = await ctx.renderAsync();
      const saved = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
      if (!saved.base64) return fail("failed");
      const out = await requestScan(base, saved.base64);
      if ("result" in out) {
        show(out.result);
        setStatus("idle");
      } else fail(out.error);
    } catch {
      fail("failed");
    }
  };

  const failed = status !== "idle" && status !== "checking";

  return (
    <Screen>
      <T kind="eyebrow" color={t.grain}>Photo check</T>
      <T kind="h1" style={{ marginTop: 2 }}>Scan your food</T>
      <T color={t.mut} style={{ marginTop: 4 }}>Photograph your plate, or pick the dishes yourself.</T>

      <View style={{ marginTop: 18, borderRadius: 26, overflow: "hidden", backgroundColor: t.card, borderWidth: 2, borderStyle: uri ? "solid" : "dashed", borderColor: t.line, aspectRatio: 4 / 3 }}>
        {uri ? (
          <Image source={{ uri }} style={{ width: "100%", height: "100%" }} contentFit="cover" accessibilityLabel="Your food photo" />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 20 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.surface, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="camera" size={30} color={t.leaf} />
            </View>
            <T kind="h3" style={{ marginTop: 12 }}>Take or choose a photo</T>
            <T kind="small" style={{ textAlign: "center" }}>One plate or bowl, from above, in good light</T>
          </View>
        )}
        {status === "checking" ? (
          <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <ActivityIndicator color="#fff" size="large" />
            <Text style={{ color: "#fff", fontFamily: font.textSemi }}>Looking at your plate…</Text>
          </View>
        ) : null}
      </View>

      <Row gap={10} style={{ marginTop: 14 }}>
        <Button label="Camera" onPress={() => pick("camera")} disabled={status === "checking"} style={{ flex: 1 }} />
        <Button label="Gallery" kind="quiet" onPress={() => pick("gallery")} disabled={status === "checking"} style={{ flex: 1 }} />
      </Row>
      {!result ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { setStatus("idle"); show(EMPTY_RESULT); }} style={{ marginTop: 14, minHeight: 44, justifyContent: "center" }}>
          <Text style={{ fontFamily: font.textBold, color: t.leaf }}>No photo? Pick the dishes yourself →</Text>
        </Pressable>
      ) : null}

      {failed ? (
        <Card style={{ marginTop: 14, backgroundColor: t.tintLeaf, borderColor: t.tintLeaf }}>
          <T>{SCAN_MESSAGES[status as ScanError]}</T>
        </Card>
      ) : null}

      {result ? <ResultCard key={result.id} r={result.r} diet={diet} /> : null}
      <Note />
    </Screen>
  );
}

function ResultCard({ r, diet }: { r: ScanResult; diet: Diet }) {
  const t = useTheme();
  const [ai, setAi] = useState(r.items);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [mult, setMult] = useState(1);
  const [added, setAdded] = useState(false);
  const dishes = useMemo(() => dishesFor(diet), [diet]);

  const picked = dishes.filter((d) => picks[d.id]).map((d) => ({ d, item: dishItem(d, picks[d.id]) }));
  const all: ScanResult = { ...r, items: [...ai, ...picked.map((x) => x.item)] };
  const s = scanTotals(all, mult);
  const onlyPicked = !ai.length;

  const step = (id: string, by: number) => {
    setPicks((p) => {
      const n = Math.max(0, (p[id] ?? 0) + by);
      const next = { ...p };
      if (n) next[id] = n;
      else delete next[id];
      return next;
    });
    setAdded(false);
  };

  const add = () => {
    const photo = picked.find((x) => x.d.photo)?.d.photo ?? null;
    updateDay(todayKey(), (d) => {
      d.food.push(scanToEntry(all, mult, photo));
      return d;
    });
    setAdded(true);
  };

  return (
    <Card style={{ marginTop: 18, gap: 12 }}>
      <T kind="h2">{onlyPicked ? "What's on your plate" : "Result"}</T>

      {all.items.length ? (
        <>
          <View>
            <Text style={{ fontFamily: font.displayHeavy, fontSize: 34, color: t.ink }}>
              {s.kcalLow === s.kcalHigh ? s.kcalLow : `${s.kcalLow}–${s.kcalHigh}`} <Text style={{ fontSize: 18, color: t.mut }}>kcal</Text>
            </Text>
            <T kind="small">{onlyPicked ? "From the Indian food tables, home-cooked portions" : `Photo confidence: ${r.confidence}`}</T>
          </View>
          <Row gap={8}>
            <Macro label="Protein" g={s.protein} colour={t.prot} />
            <Macro label="Carbs" g={s.carbs} colour={t.grain} />
            <Macro label="Fat" g={s.fat} colour={t.leaf} />
          </Row>

          <View>
            {ai.map((x, i) => (
              <ItemRow key={`ai${i}`} first={i === 0} name={x.name} sub={`${x.portion} · ${x.protein} g protein`} kcal={`${Math.round(x.kcalLow * mult)}–${Math.round(x.kcalHigh * mult)}`}>
                <RoundButton icon="close" label={`Remove ${x.name}`} onPress={() => { setAi((a) => a.filter((_, j) => j !== i)); setAdded(false); }} />
              </ItemRow>
            ))}
            {picked.map(({ d, item }, i) => (
              <ItemRow key={d.id} first={!ai.length && i === 0} name={d.n} sub={`${item.portion} · ${item.protein} g protein`} kcal={String(Math.round(item.kcalLow * mult))}>
                <RoundButton icon="remove" label={`One less ${d.n}`} onPress={() => step(d.id, -1)} />
                <RoundButton icon="add" label={`One more ${d.n}`} onPress={() => step(d.id, 1)} />
              </ItemRow>
            ))}
          </View>
          {!onlyPicked && r.note ? <T kind="small">{r.note}</T> : null}

          <T kind="h3">How much did you eat?</T>
          <Row gap={8} wrap>
            {PORTIONS.map((o) => <Chip key={o.v} label={o.l} on={mult === o.v} onPress={() => { setMult(o.v); setAdded(false); }} />)}
          </Row>
          {added ? (
            <Button label="Added · see Today" kind="quiet" onPress={() => router.push("/")} />
          ) : (
            <Button label={`Add ${s.kcalMid} kcal to today`} onPress={add} />
          )}
        </>
      ) : (
        <T color={t.mut}>Nothing yet. Search below and tap + for each dish on your plate.</T>
      )}

      <DishPicker dishes={dishes} picks={picks} onStep={step} hasAi={ai.length > 0} />
    </Card>
  );
}

function ItemRow({ first, name, sub, kcal, children }: { first: boolean; name: string; sub: string; kcal: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Row gap={10} style={{ paddingVertical: 8, borderTopWidth: first ? 0 : 1, borderTopColor: t.line }}>
      <View style={{ flex: 1 }}>
        <T kind="h3">{name}</T>
        <T kind="small">{sub}</T>
      </View>
      <T style={{ fontFamily: font.textSemi }}>{kcal}</T>
      {children}
    </Row>
  );
}

function RoundButton({ icon, label, onPress }: { icon: "close" | "add" | "remove"; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: t.line, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={18} color={t.ink} />
    </Pressable>
  );
}

function DishPicker({ dishes, picks, onStep, hasAi }: { dishes: Dish[]; picks: Record<string, number>; onStep: (id: string, by: number) => void; hasAi: boolean }) {
  const t = useTheme();
  const [q, setQ] = useState("");
  const found = searchDishes(dishes, q);
  const shown = q ? found.slice(0, 25) : found.slice(0, 10);
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 14 }}>
      <T kind="h3">{hasAi ? "Missed something? Add a dish" : "Add a dish"}</T>
      <TextInput
        accessibilityLabel="Search dishes"
        value={q}
        onChangeText={setQ}
        placeholder="Search: roti, dal, idli, biryani…"
        placeholderTextColor={t.mut}
        autoCorrect={false}
        style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: t.line, paddingHorizontal: 14, fontFamily: font.text, fontSize: 15, color: t.ink }}
      />
      {shown.map((d) => {
        const it = dishItem(d);
        return (
          <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={`Add ${d.n}`} onPress={() => onStep(d.id, 1)}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6, opacity: pressed ? 0.7 : 1 })}>
            <Photo slug={d.photo} style={{ width: 44, height: 44 }} rounded={12} />
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: font.textSemi }}>{d.n}</T>
              <T kind="small">{d.unit} · {it.kcalLow} kcal · {it.protein} g protein</T>
            </View>
            <View style={{ minWidth: 44, height: 44, borderRadius: 22, backgroundColor: t.tintLeaf, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 }}>
              {picks[d.id] ? <Text style={{ fontFamily: font.textBold, color: t.leaf }}>+{picks[d.id]}</Text> : <Ionicons name="add" size={22} color={t.leaf} />}
            </View>
          </Pressable>
        );
      })}
      {!shown.length ? <T color={t.mut}>No dish by that name yet. Try a shorter word.</T> : null}
      {!q && found.length > shown.length ? <T kind="small">Search to see all {found.length} dishes.</T> : null}
    </View>
  );
}

function Macro({ label, g, colour }: { label: string; g: number; colour: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.card, borderRadius: 16, padding: 12 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colour }} />
      <Text style={{ fontFamily: font.display, fontSize: 20, color: t.ink, marginTop: 6 }}>{g} g</Text>
      <T kind="small">{label}</T>
    </View>
  );
}
