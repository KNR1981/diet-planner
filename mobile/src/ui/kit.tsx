/** Small building blocks shared by every screen. */
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PHOTO_FILES } from "../photoFiles";
import { font, type, useTheme } from "./theme";

/** A real food photo; a soft tinted tile when there is none (never a broken image). */
export function Photo({ slug, style, rounded = 16 }: { slug: string | null | undefined; style?: StyleProp<ViewStyle>; rounded?: number }) {
  const t = useTheme();
  const src = slug ? PHOTO_FILES[slug] : undefined;
  return (
    <View style={[{ overflow: "hidden", borderRadius: rounded, backgroundColor: t.card }, style]}>
      {src ? (
        <Image source={src} contentFit="cover" transition={150} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: t.tintLeaf }]} />
      )}
    </View>
  );
}

/** Scrolling page with the theme background and room for the tab bar. */
export function Screen({ children, bottom = 32, header }: { children: ReactNode; bottom?: number; header?: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {header}
      <ScrollView
        contentContainerStyle={{ paddingTop: header ? 0 : insets.top + 12, paddingHorizontal: 18, paddingBottom: bottom }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function T({ children, style, kind = "body", color, numberOfLines }: {
  children: ReactNode; style?: StyleProp<TextStyle>; kind?: keyof typeof type; color?: string; numberOfLines?: number;
}) {
  const t = useTheme();
  return <Text numberOfLines={numberOfLines} style={[type[kind], { color: color ?? (kind === "small" ? t.mut : t.ink) }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.surface, borderRadius: 22, borderWidth: 1, borderColor: t.line, padding: 16 }, style]}>{children}</View>;
}

export function Button({ label, onPress, kind = "solid", disabled, style }: {
  label: string; onPress: () => void; kind?: "solid" | "quiet"; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const solid = kind === "solid";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 52, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 22,
          backgroundColor: solid ? t.btn : "transparent", borderWidth: solid ? 0 : 1, borderColor: t.line,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <Text style={{ fontFamily: font.textBold, fontSize: 16, color: solid ? t.btnInk : t.ink }}>{label}</Text>
    </Pressable>
  );
}

/** A tappable chip: filled when on. */
export function Chip({ label, on, onPress, tick }: { label: string; on: boolean; onPress: () => void; tick?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 40, paddingHorizontal: 15, borderRadius: 999, justifyContent: "center",
        backgroundColor: on ? t.btn : t.surface, borderWidth: 1, borderColor: on ? t.btn : t.line, opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ fontFamily: font.textSemi, fontSize: 14, color: on ? t.btnInk : t.ink }}>{tick && on ? "✓ " : ""}{label}</Text>
    </Pressable>
  );
}

export function Row({ children, gap = 8, wrap, style }: { children: ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", gap, flexWrap: wrap ? "wrap" : "nowrap", alignItems: "center" }, style]}>{children}</View>;
}

/** Food-label mark: green square for veg, brown for non-veg. */
export function VegMark({ veg }: { veg: boolean }) {
  const c = veg ? "#1f8a4c" : "#8a3b12";
  return (
    <View accessibilityRole="image" accessibilityLabel={veg ? "Vegetarian" : "Non-vegetarian"}
      style={{ width: 14, height: 14, borderWidth: 1.5, borderColor: c, borderRadius: 3, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c }} />
    </View>
  );
}

export function Pill({ label, bg, color }: { label: string; bg: string; color: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 }}>
      <Text style={{ fontFamily: font.textBold, fontSize: 12.5, color }}>{label}</Text>
    </View>
  );
}

export const Note = () => <T kind="small" style={{ marginTop: 18 }}>Calories and macros are estimates, not medical advice.</T>;
