/** The website's colours (app/globals.css), light and dark, following the phone's setting. */
import { useColorScheme } from "react-native";

const light = {
  bg: "#fbf7f0", surface: "#ffffff", ink: "#1f1b16", mut: "#6e655b", card: "#f5efe5", line: "#ece3d5",
  leaf: "#2f7d4f", deep: "#17432a", grain: "#d8901c", prot: "#d9503a", btn: "#1f5c38", btnInk: "#ffffff",
  tintLeaf: "#e6f2e9", onDeep: "#ffffff", onDeepMut: "rgba(255,255,255,0.72)", ring: "rgba(255,255,255,0.16)",
};

const dark: typeof light = {
  bg: "#14110d", surface: "#1d1914", ink: "#f1ebe2", mut: "#a89d8f", card: "#26211a", line: "#322b22",
  leaf: "#6cc58b", deep: "#0f2a1a", grain: "#eab155", prot: "#ee7a62", btn: "#7bd39a", btnInk: "#10170f",
  tintLeaf: "#1c2d21", onDeep: "#ffffff", onDeepMut: "rgba(255,255,255,0.72)", ring: "rgba(255,255,255,0.14)",
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === "dark" ? dark : light;
}

/** Outfit for headings and numbers, Inter for text (the fonts chosen for the website). Loaded in app/_layout.tsx. */
export const font = {
  display: "Outfit_700Bold",
  displayHeavy: "Outfit_800ExtraBold",
  displaySemi: "Outfit_600SemiBold",
  text: "Inter_400Regular",
  textMedium: "Inter_500Medium",
  textSemi: "Inter_600SemiBold",
  textBold: "Inter_700Bold",
};

export const type = {
  h1: { fontFamily: font.display, fontSize: 30, lineHeight: 35, letterSpacing: -0.6 },
  h2: { fontFamily: font.display, fontSize: 21, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontFamily: font.displaySemi, fontSize: 16, lineHeight: 21 },
  body: { fontFamily: font.text, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.text, fontSize: 13, lineHeight: 18 },
  eyebrow: { fontFamily: font.textBold, fontSize: 11.5, letterSpacing: 1.1, textTransform: "uppercase" as const },
};
