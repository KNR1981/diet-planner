"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "./store";

/** Store snapshot; sends people without a profile to onboarding. */
export function useProfileOrRedirect() {
  const s = useStore();
  const router = useRouter();
  useEffect(() => {
    if (s && !s.profile) router.replace("/onboarding");
  }, [s, router]);
  return s && s.profile ? { s, profile: s.profile } : null;
}
