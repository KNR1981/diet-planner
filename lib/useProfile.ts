"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useStore } from "./store";

/**
 * True once this page may show: signed in, agreed to the privacy notice and
 * synced (or accounts aren't set up). Otherwise sends them to sign in.
 */
export function useAccountGate(): boolean {
  const a = useAuth();
  const router = useRouter();
  const path = usePathname();
  const needsLogin = a.status === "signed_out" || (a.status === "signed_in" && a.accountReady && !a.account?.consentAt);
  useEffect(() => {
    if (needsLogin) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [needsLogin, router, path]);
  return a.status === "off" || (a.status === "signed_in" && Boolean(a.account?.consentAt) && a.synced);
}

/** Store snapshot; sends people to sign in, and those without a profile to onboarding. */
export function useProfileOrRedirect() {
  const ok = useAccountGate();
  const s = useStore();
  const router = useRouter();
  useEffect(() => {
    if (ok && s && !s.profile) router.replace("/onboarding");
  }, [ok, s, router]);
  return ok && s && s.profile ? { s, profile: s.profile } : null;
}
