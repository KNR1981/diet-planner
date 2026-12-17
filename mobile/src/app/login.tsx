/** Sign in or create an account (email and password, or Google), then agree to the privacy notice. */
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Linking from "expo-linking";
import { Redirect } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { CONSENT_TEXT, authMessage, giveConsent } from "@shared/account";
import { markSigningIn, useAuth } from "../auth";
import { supabase } from "../supabase";
import { Button, Card, Row, Screen, T } from "../ui/kit";
import { font, useTheme } from "../ui/theme";

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const t = useTheme();
  const a = useAuth();

  if (a.status === "off" || (a.status === "signed_in" && a.account?.consentAt)) return <Redirect href="/" />;
  if (a.status === "loading" || (a.status === "signed_in" && !a.accountReady)) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={t.leaf} />
      </View>
    );
  }
  if (a.status === "signed_in" && !a.account) {
    return (
      <Screen>
        <T kind="h1" style={{ marginTop: 20 }}>We couldn&apos;t load your account</T>
        <T color={t.mut} style={{ marginTop: 8 }}>The account database may not be set up yet, or the connection dropped.</T>
        <Button label="Try again" onPress={() => void a.reloadAccount()} style={{ marginTop: 18 }} />
        <Button label="Sign out" kind="quiet" onPress={() => void a.signOut()} style={{ marginTop: 10 }} />
      </Screen>
    );
  }
  if (a.status === "signed_in" && a.account) return <Consent id={a.account.id} name={a.account.name} />;
  return <SignIn />;
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; secure?: boolean; email?: boolean; name?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <T style={{ fontFamily: font.textSemi }}>{props.label}</T>
      <TextInput
        accessibilityLabel={props.label}
        value={props.value}
        onChangeText={props.onChange}
        secureTextEntry={props.secure}
        autoCapitalize={props.name ? "words" : "none"}
        autoCorrect={false}
        keyboardType={props.email ? "email-address" : "default"}
        textContentType={props.secure ? "password" : props.email ? "emailAddress" : props.name ? "name" : "none"}
        autoComplete={props.secure ? "password" : props.email ? "email" : props.name ? "name" : "off"}
        style={{ minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, paddingHorizontal: 14, fontFamily: font.text, fontSize: 16, color: t.ink }}
      />
    </View>
  );
}

function Agree({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onToggle} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
      <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: on ? t.leaf : t.line, backgroundColor: on ? t.leaf : "transparent", alignItems: "center", justifyContent: "center", marginTop: 2 }}>
        {on ? <Ionicons name="checkmark" size={18} color={t.btnInk} /> : null}
      </View>
      <T kind="small" style={{ flex: 1, color: t.ink }}>{CONSENT_TEXT}</T>
    </Pressable>
  );
}

function SignIn() {
  const t = useTheme();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    if (!supabase) return;
    setError(null);
    setInfo(null);
    if (mode === "up" && !name.trim()) return setError("Add your name.");
    if (mode === "up" && !agree) return setError("Tick the box to agree before creating your account.");
    if (password.length < 8) return setError("Use a password of at least 8 characters.");
    setBusy(true);
    markSigningIn();
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim(), consent: "true" } } });
        if (error) throw error;
        if (!data.session) setInfo("Almost done: open the link we emailed you, then sign in here.");
      }
    } catch (err) {
      markSigningIn(false);
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    if (!supabase) return;
    setError(null);
    const redirectTo = Linking.createURL("login");
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true } });
    if (error || !data.url) {
      return setError(error && /provider is not enabled|unsupported provider/i.test(error.message) ? "Google sign-in isn't switched on yet. Use email for now." : authMessage(error));
    }
    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== "success") return;
    const code = new URL(res.url).searchParams.get("code");
    if (!code) return setError("Google sign-in didn't finish. Try again.");
    markSigningIn();
    const { error: ex } = await supabase.auth.exchangeCodeForSession(code);
    if (ex) {
      markSigningIn(false);
      setError(authMessage(ex));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <T kind="eyebrow" color={t.grain} style={{ marginTop: 12 }}>Diet Planner</T>
        <T kind="h1" style={{ marginTop: 2 }}>{mode === "in" ? "Sign in" : "Create your account"}</T>
        <T color={t.mut} style={{ marginTop: 4 }}>Your plan stays the same on your phone and the website.</T>

        <Row gap={4} style={{ marginTop: 18, backgroundColor: t.card, borderRadius: 999, padding: 4 }}>
          {(["in", "up"] as const).map((m) => (
            <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: mode === m }} onPress={() => { setMode(m); setError(null); setInfo(null); }}
              style={{ flex: 1, minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: mode === m ? t.surface : "transparent" }}>
              <Text style={{ fontFamily: font.textSemi, color: mode === m ? t.ink : t.mut }}>{m === "in" ? "Sign in" : "New here"}</Text>
            </Pressable>
          ))}
        </Row>

        <Card style={{ marginTop: 16, gap: 14 }}>
          <Pressable accessibilityRole="button" onPress={google}
            style={({ pressed }) => ({ minHeight: 50, borderRadius: 999, borderWidth: 1, borderColor: t.line, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
            <Ionicons name="logo-google" size={20} color={t.ink} />
            <Text style={{ fontFamily: font.textSemi, color: t.ink, fontSize: 16 }}>Continue with Google</Text>
          </Pressable>
          <T kind="small" style={{ textAlign: "center" }}>or with email</T>
          {mode === "up" ? <Field label="Your name" value={name} onChange={setName} name /> : null}
          <Field label="Email" value={email} onChange={setEmail} email />
          <Field label="Password (at least 8 characters)" value={password} onChange={setPassword} secure />
          {mode === "up" ? <Agree on={agree} onToggle={() => setAgree(!agree)} /> : null}
          {error ? <T color={t.prot}>{error}</T> : null}
          {info ? <T color={t.leaf}>{info}</T> : null}
          <Button label={busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"} onPress={submit} disabled={busy} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Consent({ id, name }: { id: string; name: string | null }) {
  const t = useTheme();
  const a = useAuth();
  const [n, setN] = useState(name ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!supabase) return;
    if (!n.trim()) return setError("Add your name.");
    if (!agree) return setError("Tick the box to agree before you continue.");
    setBusy(true);
    try {
      await giveConsent(supabase, id, n);
      await a.reloadAccount();
    } catch (err) {
      setError(authMessage(err));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <T kind="h1" style={{ marginTop: 20 }}>One last step</T>
      <Card style={{ marginTop: 16, gap: 14 }}>
        <Field label="Your name" value={n} onChange={setN} name />
        <Agree on={agree} onToggle={() => setAgree(!agree)} />
        {error ? <T color={t.prot}>{error}</T> : null}
        <Button label={busy ? "One moment…" : "Agree and continue"} onPress={save} disabled={busy} />
        <Button label="Not you? Sign out" kind="quiet" onPress={() => void a.signOut()} />
      </Card>
    </Screen>
  );
}
