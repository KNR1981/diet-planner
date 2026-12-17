"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

export default function Home() {
  const s = useStore();
  const router = useRouter();
  useEffect(() => {
    if (s) router.replace(s.profile ? "/today" : "/onboarding");
  }, [s, router]);
  return <p className="py-16 text-center text-mut">Loading your plan…</p>;
}
