import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { ActivityIndicator, View, type ColorValue } from "react-native";
import { useAuth } from "../../auth";
import { useStore } from "../../store";
import { font, useTheme } from "../../ui/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];
const icon = (on: IconName, off: IconName) => ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) =>
  <Ionicons name={focused ? on : off} color={color as string} size={size} />;

export default function TabsLayout() {
  const t = useTheme();
  const s = useStore();
  const a = useAuth();

  // Signed out, or not yet agreed to the privacy notice: sign in first.
  if (a.status === "signed_out" || (a.status === "signed_in" && a.accountReady && !a.account?.consentAt)) return <Redirect href="/login" />;
  const waiting = a.status !== "off" && !(a.status === "signed_in" && a.account?.consentAt && a.synced);

  if (!s || waiting) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={t.leaf} />
      </View>
    );
  }
  // New on this phone: set up first.
  if (!s.profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.leaf,
        tabBarInactiveTintColor: t.mut,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line },
        tabBarLabelStyle: { fontFamily: font.textSemi, fontSize: 11 },
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Today", tabBarIcon: icon("sunny", "sunny-outline") }} />
      <Tabs.Screen name="plan" options={{ title: "Plan", tabBarIcon: icon("restaurant", "restaurant-outline") }} />
      <Tabs.Screen name="scan" options={{ title: "Scan", tabBarIcon: icon("camera", "camera-outline") }} />
      <Tabs.Screen name="recipes" options={{ title: "Recipes", tabBarIcon: icon("book", "book-outline") }} />
      <Tabs.Screen name="workout" options={{ title: "Workout", tabBarIcon: icon("barbell", "barbell-outline") }} />
    </Tabs>
  );
}
