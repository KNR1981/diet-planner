/**
 * Phone version of components/AuthProvider.tsx: who is signed in, their member
 * code, and keeping this phone's data in step with their account.
 */
import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { fetchAccount, recordLogin, startSync, type Account } from "@shared/account";
import { clearSaved, onLocalChange, readSaved, ready, replaceSaved } from "./store";
import { authEnabled, supabase } from "./supabase";

type Status = "off" | "loading" | "signed_out" | "signed_in";

interface AuthState {
  status: Status;
  account: Account | null;
  accountReady: boolean;
  synced: boolean;
  reloadAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  status: "off", account: null, accountReady: true, synced: true, reloadAccount: async () => {}, signOut: async () => {},
});
export const useAuth = () => useContext(Ctx);

/** Set just before a sign-in starts, so the sign-in is counted once. */
let justSignedIn = false;
export const markSigningIn = (on = true) => {
  justSignedIn = on;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(authEnabled ? undefined : null);
  const [looked, setLooked] = useState<{ userId: string; account: Account | null } | null>(null);
  const [syncedFor, setSyncedFor] = useState<string | null>(null);

  const userId = session?.user.id ?? null;
  const status: Status = !authEnabled ? "off" : session === undefined ? "loading" : session ? "signed_in" : "signed_out";
  const accountReady = !authEnabled || (userId !== null && looked?.userId === userId);
  const account = accountReady && looked?.userId === userId ? looked.account : null;
  const synced = !authEnabled || (userId !== null && syncedFor === userId);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const reloadAccount = useCallback(async () => {
    if (!supabase || !userId) return;
    const acc = await fetchAccount(supabase).catch(() => null);
    setLooked({ userId, account: acc });
  }, [userId]);

  useEffect(() => {
    if (!supabase || !userId) return;
    let live = true;
    fetchAccount(supabase)
      .catch(() => null)
      .then((acc) => live && setLooked({ userId, account: acc }));
    if (justSignedIn) {
      justSignedIn = false;
      void recordLogin(supabase, userId, "phone");
    }
    return () => {
      live = false;
    };
  }, [userId]);

  const consented = Boolean(account?.consentAt);
  useEffect(() => {
    const sb = supabase;
    if (!sb || !userId || !consented) return;
    let sync: ReturnType<typeof startSync> | null = null;
    let stopped = false;
    // Wait until this phone's own copy is read, so nothing is overwritten.
    void ready().then(() => {
      if (stopped) return;
      sync = startSync({ sb, userId, read: readSaved, replace: replaceSaved, onLocalChange });
      void sync.ready.then(() => !stopped && setSyncedFor(userId));
    });
    const sub = AppState.addEventListener("change", (s) => s === "active" && void sync?.refresh());
    const every = setInterval(() => AppState.currentState === "active" && void sync?.refresh(), 60_000);
    return () => {
      stopped = true;
      sync?.stop();
      sub.remove();
      clearInterval(every);
    };
  }, [userId, consented]);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    clearSaved();
    setLooked(null);
    setSyncedFor(null);
  }, []);

  return <Ctx.Provider value={{ status, account, accountReady, synced, reloadAccount, signOut }}>{children}</Ctx.Provider>;
}
