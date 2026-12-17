"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

/** Where the landing page's buttons go: setup for new people, today's plan for everyone else. */
export default function Start() {
  const s = useStore();
  const router = useRouter();
  useEffect(() => {
    if (s) router.replace(s.profile ? "/today" : "/onboarding");
  }, [s, router]);
  return <p className="py-16 text-center text-mut">Loading your plan…</p>;
}
