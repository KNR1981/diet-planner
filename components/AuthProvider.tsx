"use client";

/**
 * Who is signed in, their member code, and keeping this browser's data in step
 * with their account. When Supabase isn't set up, status is "off" and the app
 * keeps working on this device only.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { fetchAccount, recordLogin, startSync, type Account } from "@/lib/account";
import { clearSaved, onLocalChange, readSaved, replaceSaved } from "@/lib/store";
import { authEnabled, supabase } from "@/lib/supabaseClient";

type Status = "off" | "loading" | "signed_out" | "signed_in";

interface AuthState {
  status: Status;
  session: Session | null;
  account: Account | null;
  /** True once the signed-in account has been looked up (account may still be null if that failed). */
  accountReady: boolean;
  /** False until this browser has the account's latest data. */
  synced: boolean;
  reloadAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  status: "off", session: null, account: null, accountReady: true, synced: true,
  reloadAccount: async () => {}, signOut: async () => {},
});

export const useAuth = () => useContext(Ctx);

/** Set just before a sign-in starts, so the sign-in is counted once. */
export const JUST_SIGNED_IN = "dp.justSignedIn";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(authEnabled ? undefined : null);
  // Each result remembers whose it is, so a stale one never shows for another person.
  const [looked, setLooked] = useState<{ userId: string; account: Account | null } | null>(null);
  const [syncedFor, setSyncedFor] = useState<string | null>(null);

  const userId = session?.user.id ?? null;
  const status: Status = !authEnabled ? "off" : session === undefined ? "loading" : session ? "signed_in" : "signed_out";
  const accountReady = !authEnabled || (userId !== null && looked?.userId === userId);
  const account = accountReady && looked?.userId === userId ? looked.account : null;
  const synced = !authEnabled || (userId !== null && syncedFor === userId);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const reloadAccount = useCallback(async () => {
    const sb = supabase();
    if (!sb || !userId) return;
    const acc = await fetchAccount(sb).catch(() => null);
    setLooked({ userId, account: acc });
  }, [userId]);

  // Load the account and count the sign-in once.
  useEffect(() => {
    const sb = supabase();
    if (!sb || !userId) return;
    let live = true;
    fetchAccount(sb)
      .catch(() => null)
      .then((acc) => live && setLooked({ userId, account: acc }));
    if (sessionStorage.getItem(JUST_SIGNED_IN)) {
      sessionStorage.removeItem(JUST_SIGNED_IN);
      void recordLogin(sb, userId, "web");
    }
    return () => {
      live = false;
    };
  }, [userId]);

  // Sync once they have agreed to the privacy notice.
  const consented = Boolean(account?.consentAt);
  useEffect(() => {
    const sb = supabase();
    if (!sb || !userId || !consented) return;
    const sync = startSync({ sb, userId, read: readSaved, replace: replaceSaved, onLocalChange });
    void sync.ready.then(() => setSyncedFor(userId));
    const onShow = () => document.visibilityState === "visible" && void sync.refresh();
    document.addEventListener("visibilitychange", onShow);
    const every = setInterval(() => document.visibilityState === "visible" && void sync.refresh(), 60_000);
    return () => {
      sync.stop();
      document.removeEventListener("visibilitychange", onShow);
      clearInterval(every);
    };
  }, [userId, consented]);

  const signOut = useCallback(async () => {
    await supabase()?.auth.signOut();
    clearSaved(); // the next person on this browser starts clean
    setLooked(null);
    setSyncedFor(null);
  }, []);

  return <Ctx.Provider value={{ status, session: session ?? null, account, accountReady, synced, reloadAccount, signOut }}>{children}</Ctx.Provider>;
}
