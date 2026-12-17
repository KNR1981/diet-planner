"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Icon } from "@/components/Icon";
import { useAccountGate } from "@/lib/useProfile";

export default function AccountPage() {
  const ok = useAccountGate();
  const a = useAuth();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  if (a.status === "off") {
    return (
      <div className="mx-auto grid max-w-md gap-4 py-6">
        <h1 className="h1">My account</h1>
        <p className="card p-5 text-mut">Accounts aren&rsquo;t set up in this copy of the app, so everything is saved on this device only.</p>
      </div>
    );
  }
  if (!ok || !a.account) return <p className="py-16 text-center text-mut">Loading your account…</p>;
  const acc = a.account;

  const copy = async () => {
    await navigator.clipboard?.writeText(acc.memberCode).catch(() => {});
    setCopied(true);
  };

  return (
    <div className="mx-auto grid max-w-md gap-5 py-2">
      <div>
        <p className="eyebrow">My account</p>
        <h1 className="h1 mt-1.5">{acc.name || "Hello"}</h1>
        <p className="mt-1 text-mut">{acc.email}</p>
      </div>

      <section className="rounded-3xl bg-gradient-to-br from-btn to-deep p-5 text-white">
        <p className="text-sm font-semibold text-white/80">Your member code</p>
        <p className="mt-1 font-display text-4xl font-bold tracking-wider">{acc.memberCode}</p>
        <p className="mt-2 text-sm text-white/80">Share this code if you need help, so we can find your account.</p>
        <button type="button" onClick={copy} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-4 font-semibold hover:bg-white/25">
          <Icon name={copied ? "check" : "copy"} className="size-4" /> {copied ? "Copied" : "Copy code"}
        </button>
      </section>

      <section className="card grid gap-1 p-2">
        <Row href="/onboarding" icon="setup" label="Edit my setup" />
        {acc.isAdmin ? <Row href="/admin" icon="shield" label="Admin panel" /> : null}
      </section>

      <p className="text-sm text-mut">
        Your plan, meals and workouts are saved to this account, so they&rsquo;re the same on the website and the phone app.
      </p>
      <button type="button" className="btn-alt" onClick={async () => { await a.signOut(); router.replace("/login"); }}>
        Sign out
      </button>
    </div>
  );
}

function Row({ href, icon, label }: { href: string; icon: "setup" | "shield"; label: string }) {
  return (
    <Link href={href} className="flex min-h-12 items-center gap-3 rounded-2xl px-3 font-semibold hover:bg-card">
      <Icon name={icon} className="size-5 text-leaf" />
      <span className="flex-1">{label}</span>
      <Icon name="arrow" className="size-4 text-mut" />
    </Link>
  );
}
