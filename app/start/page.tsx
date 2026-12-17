"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useAccountGate } from "@/lib/useProfile";

/** Where the landing page's buttons go: setup for new people, today's plan for everyone else. */
export default function Start() {
  const ok = useAccountGate(); // signed in and synced first, so a new device gets its plan
  const s = useStore();
  const router = useRouter();
  useEffect(() => {
    if (s && ok) router.replace(s.profile ? "/today" : "/onboarding");
  }, [s, ok, router]);
  return <p className="py-16 text-center text-mut">Loading your plan…</p>;
}
