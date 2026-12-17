/** My account: member code, edit setup, sign out. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, Share, Text, View } from "react-native";
import { useAuth } from "../auth";
import { Button, Card, Screen, T } from "../ui/kit";
import { font, useTheme } from "../ui/theme";

export default function AccountScreen() {
  const t = useTheme();
  const a = useAuth();
  const acc = a.account;

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={() => router.back()}
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="chevron-back" size={22} color={t.ink} />
      </Pressable>
      <T kind="eyebrow" color={t.grain} style={{ marginTop: 14 }}>My account</T>

      {a.status === "off" || !acc ? (
        <T color={t.mut} style={{ marginTop: 8 }}>Accounts aren&apos;t set up in this copy of the app, so everything is saved on this phone only.</T>
      ) : (
        <>
          <T kind="h1" style={{ marginTop: 2 }}>{acc.name || "Hello"}</T>
          <T color={t.mut}>{acc.email}</T>

          <View style={{ backgroundColor: t.deep, borderRadius: 26, padding: 20, marginTop: 18 }}>
            <Text style={{ fontFamily: font.textSemi, color: t.onDeepMut }}>Your member code</Text>
            <Text selectable style={{ fontFamily: font.displayHeavy, fontSize: 36, letterSpacing: 2, color: t.onDeep, marginTop: 4 }}>{acc.memberCode}</Text>
            <Text style={{ fontFamily: font.text, color: t.onDeepMut, marginTop: 6 }}>Share this code if you need help, so we can find your account.</Text>
            <Pressable accessibilityRole="button" onPress={() => void Share.share({ message: `My Diet Planner member code: ${acc.memberCode}` })}
              style={{ alignSelf: "flex-start", marginTop: 12, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: t.ring, flexDirection: "row", gap: 8, alignItems: "center" }}>
              <Ionicons name="share-outline" size={18} color={t.onDeep} />
              <Text style={{ fontFamily: font.textSemi, color: t.onDeep }}>Share code</Text>
            </Pressable>
          </View>

          <Card style={{ marginTop: 16, gap: 10 }}>
            <Button label="Edit my setup" kind="quiet" onPress={() => router.push("/onboarding")} />
            {acc.isAdmin ? <T kind="small">You&apos;re the admin: open the admin panel on the website, at /admin.</T> : null}
          </Card>
          <T kind="small" style={{ marginTop: 14 }}>Your plan, meals and workouts are saved to this account, so they&apos;re the same on the phone and the website.</T>
          <Button label="Sign out" kind="quiet" style={{ marginTop: 14 }} onPress={async () => { await a.signOut(); router.replace("/login"); }} />
        </>
      )}
    </Screen>
  );
}
