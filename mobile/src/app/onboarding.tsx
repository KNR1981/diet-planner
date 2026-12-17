/** Setup in 7 steps, the same questions and rules as the website's /onboarding. */
import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isLosing, LIMITS, projectedLossKg, targets, validateBody } from "@shared/nutrition";
import { allowProtein, label, OPTS, proteinTag, type Opt } from "@shared/options";
import type { Profile } from "@shared/types";
import { clone, todayKey, update, useStore } from "../store";
import { Button, Card, Chip, Photo, Row, T } from "../ui/kit";
import { font, useTheme } from "../ui/theme";

type Draft = Omit<Profile, "age" | "h" | "w"> & { age: string; h: string; w: string; shops: string[]; fruit: string[] };
type ListKey = "prot" | "veg" | "grain" | "fruit" | "shops" | "avoid" | "health";

const DEFAULTS: Draft = {
  sex: "m", age: "", h: "", w: "", act: "1.375", goal: "lose", days: "30", diet: "veg", mix: "both",
  style: "balanced", prot: ["paneer", "dal", "curd"], grain: ["brown rice", "roti", "oats"],
  veg: ["broccoli", "cabbage", "cucumber", "spinach", "capsicum"], fruit: ["banana", "apple"],
  shops: [], avoid: [], meals: "4", cook: "15", budget: "mid", health: [],
};

const STEPS: [title: string, sub: string][] = [
  ["About you", "We use this to work out your calories. The plan is for adults 18 and over."],
  ["Your goal", "Pick one. You can change it any time."],
  ["What do you eat?", "Every meal and protein side will follow this."],
  ["Where do you shop?", "Pick all that you use. We choose ingredients these shops usually stock."],
  ["Foods you like", "Tap what you buy and enjoy. We build meals around these."],
  ["How much cooking?", "We match recipes to your time."],
  ["Your daily targets", "Here is your plan."],
];

const JAIN_SKIP = new Set(["carrot", "sweet potato", "mushroom"]);
const SHOP_COLOUR: Record<string, string> = {
  DMart: "#1f7a3e", More: "#c2412c", "Reliance Smart": "#2b5c8a", "Pure O Natural": "#4f7d22", "KPN Fresh": "#b4530c",
  "Nature's Basket": "#7a4a05", BigBasket: "#5b7a1a", Blinkit: "#8a5a00", Zepto: "#5b2a86", "Swiggy Instamart": "#b4530c",
};

function toDraft(p: Profile | null): Draft {
  if (!p) return clone(DEFAULTS);
  return {
    ...DEFAULTS, ...clone(p), age: String(p.age), h: String(p.h), w: String(p.w),
    health: p.health ?? [], shops: p.shops ?? [], fruit: p.fruit ?? DEFAULTS.fruit, mix: p.mix ?? "both",
  };
}

export default function Onboarding() {
  const s = useStore();
  if (!s) return null;
  return <Wizard existing={s.profile} />;
}

function Wizard({ existing }: { existing: Profile | null }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => toDraft(existing));
  const [msg, setMsg] = useState("");

  const set = (patch: Partial<Draft>) => {
    setMsg("");
    setD((cur) => {
      const next = { ...cur, ...patch };
      if (patch.diet) {
        next.prot = cur.prot.filter((x) => allowProtein(proteinTag(x), patch.diet!));
        if (patch.diet === "jain") next.veg = cur.veg.filter((x) => !JAIN_SKIP.has(x));
      }
      return next;
    });
  };
  const toggle = (k: ListKey) => (v: string) =>
    set({ [k]: d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v] } as Partial<Draft>);

  const go = (n: number) => {
    setStep(n);
    setMsg("");
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const next = () => {
    if (step === 0) {
      const errs = validateBody(d);
      if (errs.length) return setMsg(errs.join(" "));
    }
    if (step === 4 && !d.prot.length) return setMsg("Pick at least one protein you eat.");
    if (step < STEPS.length - 1) return go(step + 1);

    const p: Profile = { ...d, age: Number(d.age), h: Number(d.h), w: Number(d.w) };
    const today = todayKey();
    const withoutStart = (x: Partial<Profile>) => JSON.stringify({ ...x, start: undefined });
    const changed = withoutStart(existing ?? {}) !== withoutStart(p);
    p.start = existing?.start ?? today;
    update((st) => {
      const days = { ...st.days };
      if (changed && days[today]) days[today] = { ...days[today], plan: null, ate: [] };
      return { profile: p, days };
    });
    router.replace(existing ? "/plan" : "/");
  };

  const back = () => {
    if (step > 0) return go(step - 1);
    if (existing) router.back();
  };

  const [title, sub] = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 18, paddingBottom: 24 }}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {STEPS.map((_, i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? t.grain : t.line }} />
          ))}
        </View>
        <T kind="eyebrow" color={t.grain} style={{ marginTop: 18 }}>Step {step + 1} of {STEPS.length}</T>
        <T kind="h1" style={{ marginTop: 4 }}>{title}</T>
        <T color={t.mut} style={{ marginTop: 6, marginBottom: 18 }}>{sub}</T>

        {step === 0 && <AboutYou d={d} set={set} />}
        {step === 1 && <GoalStep d={d} set={set} />}
        {step === 2 && <PhotoCards opts={OPTS.diet} value={d.diet} pick={(v) => set({ diet: v as Draft["diet"] })} />}
        {step === 3 && <Shops d={d} toggle={toggle("shops")} />}
        {step === 4 && <Foods d={d} set={set} toggle={toggle} />}
        {step === 5 && <Cooking d={d} set={set} toggle={toggle} />}
        {step === 6 && <Summary d={d} />}

        {msg ? (
          <View accessibilityRole="alert" style={{ marginTop: 16, padding: 14, borderRadius: 16, backgroundColor: t.card, borderWidth: 1, borderColor: t.prot }}>
            <T color={t.prot} style={{ fontFamily: font.textSemi }}>{msg}</T>
          </View>
        ) : null}
      </ScrollView>

      <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 18, paddingTop: 12, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: t.line, backgroundColor: t.bg }}>
        {(step > 0 || existing) && <Button kind="quiet" label="Back" onPress={back} style={{ flex: 1 }} />}
        <Button label={last ? (existing ? "Save my setup" : "Start my plan") : "Continue"} onPress={next} style={{ flex: 2 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

type StepProps = { d: Draft; set: (p: Partial<Draft>) => void };

function AboutYou({ d, set }: StepProps) {
  const t = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <Row gap={0} style={{ backgroundColor: t.card, borderRadius: 999, padding: 4 }}>
        {OPTS.sex.map((o) => {
          const on = d.sex === o.v;
          return (
            <Pressable key={o.v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => set({ sex: o.v as Draft["sex"] })}
              style={{ flex: 1, minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: on ? t.surface : "transparent" }}>
              <Text style={{ fontFamily: font.textSemi, fontSize: 15, color: on ? t.ink : t.mut }}>{o.l}</Text>
            </Pressable>
          );
        })}
      </Row>
      <Stepper label="Age" unit="yrs" value={d.age} placeholder="28" min={LIMITS.age.min} max={LIMITS.age.max} onChange={(v) => set({ age: v })} />
      <Stepper label="Height" unit="cm" value={d.h} placeholder="165" min={LIMITS.heightCm.min} max={LIMITS.heightCm.max} onChange={(v) => set({ h: v })} />
      <Stepper label="Weight" unit="kg" value={d.w} placeholder="68" min={LIMITS.weightKg.min} max={LIMITS.weightKg.max} onChange={(v) => set({ w: v })} />
      <T kind="h3" style={{ marginTop: 10 }}>How active is your day?</T>
      {OPTS.act.map((o) => <RowCard key={o.v} o={o} on={d.act === o.v} onPress={() => set({ act: o.v })} />)}
    </View>
  );
}

function Stepper({ label: l, unit, value, placeholder, min, max, onChange }: {
  label: string; unit: string; value: string; placeholder: string; min: number; max: number; onChange: (v: string) => void;
}) {
  const t = useTheme();
  const bump = (by: number) => {
    const n = Number(value || placeholder);
    onChange(String(Math.min(max, Math.max(min, (Number.isFinite(n) ? n : Number(placeholder)) + by))));
  };
  const btn = (txt: string, by: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => bump(by)}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 14, backgroundColor: t.card, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ fontSize: 22, color: t.ink, fontFamily: font.textMedium }}>{txt}</Text>
    </Pressable>
  );
  return (
    <Card style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10 }}>
      <Text style={{ flex: 1, fontFamily: font.textSemi, fontSize: 15, color: t.ink }}>
        {l} <Text style={{ color: t.mut, fontFamily: font.text }}>({unit})</Text>
      </Text>
      {btn("−", -1, `Decrease ${l.toLowerCase()}`)}
      <TextInput
        accessibilityLabel={l}
        value={value}
        onChangeText={(v) => onChange(v.replace(/[^0-9.]/g, ""))}
        placeholder={placeholder}
        placeholderTextColor={t.mut}
        keyboardType="number-pad"
        maxLength={3}
        style={{ width: 64, textAlign: "center", fontFamily: font.display, fontSize: 22, color: t.ink }}
      />
      {btn("+", 1, `Increase ${l.toLowerCase()}`)}
    </Card>
  );
}

function RowCard({ o, on, onPress, top }: { o: Opt; on: boolean; onPress: () => void; top?: string }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 22, backgroundColor: t.surface,
        borderWidth: on ? 2.5 : 1, borderColor: on ? t.leaf : t.line, opacity: pressed ? 0.85 : 1,
      })}>
      {o.photo ? <Photo slug={o.photo} style={{ width: 64, height: 64 }} /> : null}
      <View style={{ flex: 1, paddingVertical: o.photo ? 0 : 4 }}>
        {top ? <T kind="eyebrow" color={t.grain}>{top}</T> : null}
        <T kind="h3">{o.l}</T>
        {o.hint ? <T kind="small" style={{ marginTop: 2 }}>{o.hint}</T> : null}
      </View>
    </Pressable>
  );
}

function GoalStep({ d, set }: StepProps) {
  const t = useTheme();
  return (
    <View style={{ gap: 12 }}>
      {OPTS.goal.map((o) => <RowCard key={o.v} o={o} on={d.goal === o.v} onPress={() => set({ goal: o.v as Draft["goal"] })} />)}
      <T kind="h3" style={{ marginTop: 10 }}>Plan length</T>
      <Row gap={8}>
        {OPTS.days.map((o) => {
          const on = d.days === o.v;
          return (
            <Pressable key={o.v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => set({ days: o.v })}
              style={{ flex: 1, minHeight: 58, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? t.ink : t.surface, borderWidth: 1, borderColor: on ? t.ink : t.line }}>
              <Text style={{ fontFamily: font.display, fontSize: 17, color: on ? t.bg : t.ink }}>{o.v}</Text>
              <Text style={{ fontFamily: font.textSemi, fontSize: 11, color: on ? t.bg : t.mut }}>days</Text>
            </Pressable>
          );
        })}
      </Row>
    </View>
  );
}

function PhotoCards({ opts, value, pick }: { opts: Opt[]; value: string; pick: (v: string) => void }) {
  const t = useTheme();
  return (
    <Row wrap gap={12}>
      {opts.map((o) => {
        const on = value === o.v;
        return (
          <Pressable key={o.v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => pick(o.v)}
            style={({ pressed }) => ({ width: "47.5%", borderRadius: 22, overflow: "hidden", backgroundColor: t.surface, borderWidth: on ? 2.5 : 1, borderColor: on ? t.leaf : t.line, opacity: pressed ? 0.85 : 1 })}>
            <Photo slug={o.photo} rounded={0} style={{ height: 118 }} />
            <View style={{ padding: 12 }}>
              <T kind="h3">{o.l}</T>
              {o.hint ? <T kind="small" style={{ marginTop: 2 }}>{o.hint}</T> : null}
            </View>
          </Pressable>
        );
      })}
    </Row>
  );
}

function Shops({ d, toggle }: { d: Draft; toggle: (v: string) => void }) {
  const t = useTheme();
  const groups = [...new Set(OPTS.shops.map((o) => o.hint))];
  return (
    <View style={{ gap: 18 }}>
      {groups.map((g) => (
        <View key={g} style={{ gap: 10 }}>
          <T kind="eyebrow" color={t.mut}>{g}</T>
          <Row wrap gap={10}>
            {OPTS.shops.filter((o) => o.hint === g).map((o) => {
              const on = d.shops.includes(o.v);
              return (
                <Pressable key={o.v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => toggle(o.v)}
                  style={({ pressed }) => ({ width: "48%", minHeight: 58, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, borderRadius: 18, backgroundColor: t.surface, borderWidth: on ? 2.5 : 1, borderColor: on ? t.leaf : t.line, opacity: pressed ? 0.85 : 1 })}>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: SHOP_COLOUR[o.v] ?? "#46504a", alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#fff", fontFamily: font.display, fontSize: 15 }}>{o.l[0]}</Text>
                  </View>
                  <Text style={{ flex: 1, fontFamily: font.textSemi, fontSize: 14, color: t.ink }}>{o.l}</Text>
                </Pressable>
              );
            })}
          </Row>
        </View>
      ))}
      <T kind="small">Skip this if you buy from anywhere.</T>
    </View>
  );
}

function ChipGroup({ title, opts, values, toggle, setAll }: {
  title: string; opts: Opt[]; values: string[]; toggle: (v: string) => void; setAll?: (v: string[]) => void;
}) {
  const t = useTheme();
  const all = opts.every((o) => values.includes(o.v));
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T kind="eyebrow" color={t.mut}>{title} · {values.filter((v) => opts.some((o) => o.v === v)).length} picked</T>
        {setAll ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setAll(all ? [] : opts.map((o) => o.v))}>
            <Text style={{ fontFamily: font.textBold, fontSize: 13, color: t.leaf }}>{all ? "Clear" : "Select all"}</Text>
          </Pressable>
        ) : null}
      </Row>
      <Row wrap gap={8}>
        {opts.map((o) => <Chip key={o.v} label={o.l} on={values.includes(o.v)} onPress={() => toggle(o.v)} tick />)}
      </Row>
    </View>
  );
}

function Foods({ d, set, toggle }: StepProps & { toggle: (k: ListKey) => (v: string) => void }) {
  const prot = OPTS.prot.filter((o) => allowProtein(o.tag, d.diet));
  const veg = OPTS.veg.filter((o) => d.diet !== "jain" || !JAIN_SKIP.has(o.v));
  return (
    <View style={{ gap: 22 }}>
      <ChipGroup title="Protein" opts={prot} values={d.prot} toggle={toggle("prot")} setAll={(v) => set({ prot: v })} />
      <ChipGroup title="Vegetables" opts={veg} values={d.veg} toggle={toggle("veg")} setAll={(v) => set({ veg: v })} />
      <ChipGroup title="Grains" opts={OPTS.grain} values={d.grain} toggle={toggle("grain")} setAll={(v) => set({ grain: v })} />
      <ChipGroup title="Fruit" opts={OPTS.fruit} values={d.fruit} toggle={toggle("fruit")} setAll={(v) => set({ fruit: v })} />
    </View>
  );
}

function Cooking({ d, set, toggle }: StepProps & { toggle: (k: ListKey) => (v: string) => void }) {
  return (
    <View style={{ gap: 12 }}>
      {OPTS.cook.map((o) => {
        const [time, hint] = (o.hint ?? "").split(" · ");
        return <RowCard key={o.v} o={{ ...o, hint }} top={time} on={d.cook === o.v} onPress={() => set({ cook: o.v })} />;
      })}
      <View style={{ gap: 22, marginTop: 12 }}>
        <View style={{ gap: 10 }}>
          <T kind="h3">Recipes from</T>
          <Row wrap gap={8}>
            {OPTS.mix.map((o) => <Chip key={o.v} label={o.l} on={(d.mix ?? "both") === o.v} onPress={() => set({ mix: o.v as Draft["mix"] })} tick />)}
          </Row>
        </View>
        <View style={{ gap: 10 }}>
          <T kind="h3">Meals a day</T>
          <Row wrap gap={8}>
            {OPTS.meals.map((o) => <Chip key={o.v} label={o.l} on={d.meals === o.v} onPress={() => set({ meals: o.v as Draft["meals"] })} tick />)}
          </Row>
        </View>
        <ChipGroup title="Never include" opts={OPTS.avoid} values={d.avoid} toggle={toggle("avoid")} />
        <ChipGroup title="Health conditions" opts={OPTS.health} values={d.health} toggle={toggle("health")} />
      </View>
    </View>
  );
}

function Summary({ d }: { d: Draft }) {
  const t = useTheme();
  const p: Profile = { ...d, age: Number(d.age), h: Number(d.h), w: Number(d.w) };
  const tg = targets(p);
  const days = Number(d.days);
  const picked = d.prot.length + d.veg.length + d.grain.length + d.fruit.length;
  const rows: [string, string][] = [
    ["Diet", label("diet", d.diet)],
    ["Shops", d.shops.length ? d.shops.slice(0, 3).join(", ") + (d.shops.length > 3 ? ` +${d.shops.length - 3}` : "") : "Anywhere"],
    ["Foods you like", `${picked} picked`],
    ["Cooking", `${label("cook", d.cook)} · ${label("mix", d.mix ?? "both")}`],
    ["Plan", `${days} days · ${label("meals", d.meals)}`],
  ];
  const delta = tg.deficit > 0 ? `−${tg.deficit} kcal a day` : tg.deficit < 0 ? `+${-tg.deficit} kcal a day` : "Maintenance";
  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: t.deep, borderRadius: 26, padding: 20 }}>
        <T color={t.onDeepMut}>Eat about</T>
        <Row gap={8} style={{ alignItems: "flex-end" }}>
          <Text style={{ fontFamily: font.displayHeavy, fontSize: 48, lineHeight: 52, color: t.onDeep }}>{tg.kcal.toLocaleString("en-IN")}</Text>
          <Text style={{ fontFamily: font.textMedium, fontSize: 15, color: t.onDeepMut, marginBottom: 8 }}>kcal a day</Text>
        </Row>
        <Row gap={8} wrap style={{ marginTop: 10 }}>
          <View style={{ backgroundColor: t.ring, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: t.onDeep, fontFamily: font.textSemi, fontSize: 13 }}>{tg.protein} g protein</Text>
          </View>
          <View style={{ backgroundColor: t.ring, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: t.onDeep, fontFamily: font.textSemi, fontSize: 13 }}>{delta}</Text>
          </View>
        </Row>
      </View>
      <Card style={{ paddingVertical: 4 }}>
        {rows.map(([k, v], i) => (
          <Row key={k} style={{ justifyContent: "space-between", paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
            <T color={t.mut}>{k}</T>
            <T style={{ fontFamily: font.textSemi, flexShrink: 1, textAlign: "right", marginLeft: 12 }}>{v}</T>
          </Row>
        ))}
      </Card>
      {isLosing(d.goal) ? (
        <T kind="small">
          That&apos;s about {tg.deficit} kcal under your maintenance of {tg.tdee}, roughly {projectedLossKg(tg.deficit, days).toFixed(1)} kg over {days} days if you stick to it.
          {d.goal === "cut" ? ` Protein is set high, ${tg.protein} g a day, to keep your muscle while you lose fat.` : ""}
          {tg.capped ? ` We held you at the safe minimum of ${tg.floor} kcal.` : ""}
        </T>
      ) : null}
      {d.health.length ? (
        <T kind="small" color={t.prot}>You picked a health condition. Please check this plan with your doctor or a dietitian before you start.</T>
      ) : null}
      <T kind="small">
        Estimate, not medical advice. We never go below {d.sex === "f" ? "1,200" : "1,500"} kcal a day or cut more than 500 kcal a day.
      </T>
    </View>
  );
}
