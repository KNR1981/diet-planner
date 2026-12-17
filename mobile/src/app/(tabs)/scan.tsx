/** Scan: photograph a plate, get an estimate of calories and macros, and add it to today. */
import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { PORTIONS, SCAN_MAX_PX, requestScan, scanToEntry, scanTotals, type ScanError, type ScanResult } from "@shared/scan";
import { todayKey, updateDay } from "../../store";
import { Button, Card, Chip, Note, Row, Screen, T } from "../../ui/kit";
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

type Status = "idle" | "checking" | ScanError | "no_server";

export default function ScanScreen() {
  const t = useTheme();
  const [uri, setUri] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<ScanResult | null>(null);

  const pick = async (from: "camera" | "gallery") => {
    const perm = from === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setStatus("failed");
      return;
    }
    const opts: ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: false };
    const res = from === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    setUri(res.assets[0].uri);
    setResult(null);
    setStatus("idle");
    check(res.assets[0]);
  };

  const check = async (a: ImagePicker.ImagePickerAsset) => {
    const base = apiBase();
    if (!base) return setStatus("no_server");
    setStatus("checking");
    try {
      const k = Math.min(1, SCAN_MAX_PX / Math.max(a.width || SCAN_MAX_PX, a.height || SCAN_MAX_PX));
      const ctx = ImageManipulator.manipulate(a.uri);
      if (k < 1) ctx.resize({ width: Math.round((a.width || SCAN_MAX_PX) * k) });
      const img = await ctx.renderAsync();
      const saved = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
      if (!saved.base64) return setStatus("failed");
      const out = await requestScan(base, saved.base64);
      if ("result" in out) {
        setResult(out.result);
        setStatus("idle");
      } else setStatus(out.error);
    } catch {
      setStatus("failed");
    }
  };

  const message: Partial<Record<Status, string>> = {
    not_connected: "Photo checking needs the AI set up on the laptop running the web app. Until then, tick meals off on Today.",
    no_server: "Photo checking works when the phone is running the app from your laptop. Start both from the laptop and try again.",
    not_food: "I couldn't see any food in this photo. Try again from above, with the whole plate in view.",
    failed: "Something went wrong checking this photo. Check the laptop's web app is running, then try again.",
  };

  return (
    <Screen>
      <T kind="eyebrow" color={t.grain}>Photo check</T>
      <T kind="h1" style={{ marginTop: 2 }}>Scan your food</T>
      <T color={t.mut} style={{ marginTop: 4 }}>Photograph your plate for calories, protein, carbs and fat.</T>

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
          <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <ActivityIndicator color="#fff" size="large" />
            <Text style={{ color: "#fff", fontFamily: font.textSemi }}>Looking at your plate…</Text>
          </View>
        ) : null}
      </View>

      <Row gap={10} style={{ marginTop: 14 }}>
        <Button label="Camera" onPress={() => pick("camera")} disabled={status === "checking"} style={{ flex: 1 }} />
        <Button label="Gallery" kind="quiet" onPress={() => pick("gallery")} disabled={status === "checking"} style={{ flex: 1 }} />
      </Row>

      {message[status] ? (
        <Card style={{ marginTop: 14, backgroundColor: t.tintLeaf, borderColor: t.tintLeaf }}>
          <T>{message[status]}</T>
        </Card>
      ) : null}

      {result ? <ResultCard key={uri ?? ""} r={result} photo={null} /> : null}
      <Note />
    </Screen>
  );
}

type ImagePickerOptions = Parameters<typeof ImagePicker.launchCameraAsync>[0];

function ResultCard({ r, photo }: { r: ScanResult; photo: string | null }) {
  const t = useTheme();
  const [mult, setMult] = useState(1);
  const [added, setAdded] = useState(false);
  const s = scanTotals(r, mult);

  const add = () => {
    const entry = scanToEntry(r, mult, photo);
    updateDay(todayKey(), (d) => {
      d.food.push(entry);
      return d;
    });
    setAdded(true);
  };

  return (
    <Card style={{ marginTop: 18, gap: 12 }}>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <View>
          <T kind="small">About</T>
          <Text style={{ fontFamily: font.displayHeavy, fontSize: 34, color: t.ink }}>{s.kcalLow}–{s.kcalHigh}</Text>
          <T kind="small">kcal · {r.confidence} confidence</T>
        </View>
      </Row>
      <Row gap={8}>
        <Macro label="Protein" g={s.protein} colour={t.prot} />
        <Macro label="Carbs" g={s.carbs} colour={t.grain} />
        <Macro label="Fat" g={s.fat} colour={t.leaf} />
      </Row>

      <View style={{ gap: 8 }}>
        {r.items.map((x, i) => (
          <Row key={i} style={{ justifyContent: "space-between", borderTopWidth: i ? 1 : 0, borderTopColor: t.line, paddingTop: i ? 8 : 0 }}>
            <View style={{ flex: 1 }}>
              <T kind="h3">{x.name}</T>
              <T kind="small">{x.portion} · {x.protein} g protein</T>
            </View>
            <T style={{ fontFamily: font.textSemi }}>{x.kcalLow}–{x.kcalHigh}</T>
          </Row>
        ))}
      </View>
      {r.note ? <T kind="small">{r.note}</T> : null}

      <T kind="h3">How much did you eat?</T>
      <Row gap={8} wrap>
        {PORTIONS.map((o) => <Chip key={o.v} label={o.l} on={mult === o.v} onPress={() => { setMult(o.v); setAdded(false); }} />)}
      </Row>
      {added ? (
        <Button label="Added · see Today" kind="quiet" onPress={() => router.push("/")} />
      ) : (
        <Button label={`Add ${s.kcalMid} kcal to today`} onPress={add} />
      )}
    </Card>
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
