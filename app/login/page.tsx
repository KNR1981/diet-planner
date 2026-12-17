"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { JUST_SIGNED_IN, useAuth } from "@/components/AuthProvider";
import { CONSENT_TEXT, authMessage, giveConsent } from "@/lib/account";
import { supabase } from "@/lib/supabaseClient";

/** Only same-site paths, never another site. */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/login") ? v : "/start");

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-mut">Loading…</p>}>
      <Login />
    </Suspense>
  );
}

function Login() {
  const a = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const done = a.status === "signed_in" && Boolean(a.account?.consentAt);

  useEffect(() => {
    if (done) router.replace(next);
  }, [done, next, router]);

  if (a.status === "off") {
    return (
      <Shell title="Accounts aren't set up yet">
        <p className="text-mut">This copy of the app saves everything on this device only. Add the Supabase keys to turn on sign-in.</p>
        <Link href="/start" className="btn">Continue without an account</Link>
      </Shell>
    );
  }
  if (a.status === "loading" || done || (a.status === "signed_in" && !a.accountReady)) {
    return <p className="py-16 text-center text-mut">Loading your account…</p>;
  }
  if (a.status === "signed_in" && !a.account) {
    return (
      <Shell title="We couldn't load your account">
        <p className="text-mut">The account database may not be set up yet, or the connection dropped. Try again in a moment.</p>
        <button type="button" className="btn-alt" onClick={() => void a.signOut()}>Sign out</button>
      </Shell>
    );
  }
  if (a.status === "signed_in" && a.account) return <Consent id={a.account.id} name={a.account.name} onDone={a.reloadAccount} />;
  return <SignIn next={next} />;
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-md gap-5 py-6">
      <div>
        <p className="eyebrow">Diet Planner</p>
        <h1 className="h1 mt-1.5">{title}</h1>
      </div>
      <section className="card grid gap-4 p-5">{children}</section>
    </div>
  );
}

function SignIn({ next }: { next: string }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setError(null);
    setInfo(null);
    if (mode === "up" && !agree) return setError("Tick the box to agree before creating your account.");
    if (password.length < 8) return setError("Use a password of at least 8 characters.");
    setBusy(true);
    sessionStorage.setItem(JUST_SIGNED_IN, "1");
    try {
      if (mode === "in") {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { data, error } = await sb.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim(), consent: "true" }, emailRedirectTo: `${location.origin}/login?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (!data.session) setInfo("Almost done: open the link we emailed you, then sign in here.");
      }
    } catch (err) {
      sessionStorage.removeItem(JUST_SIGNED_IN);
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const sb = supabase();
    if (!sb) return;
    setError(null);
    sessionStorage.setItem(JUST_SIGNED_IN, "1");
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/login?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      sessionStorage.removeItem(JUST_SIGNED_IN);
      setError(/provider is not enabled|unsupported provider/i.test(error.message) ? "Google sign-in isn't switched on yet. Use email for now." : authMessage(error));
    }
  };

  return (
    <Shell title={mode === "in" ? "Sign in" : "Create your account"}>
      <div role="group" aria-label="Sign in or sign up" className="grid grid-cols-2 gap-1 rounded-full bg-card p-1">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(null); setInfo(null); }}
            className={`min-h-11 rounded-full font-semibold transition ${mode === m ? "bg-surface text-ink shadow-soft" : "text-mut"}`}>
            {m === "in" ? "Sign in" : "New here"}
          </button>
        ))}
      </div>

      <button type="button" className="btn-alt" onClick={google}>
        <GoogleMark /> Continue with Google
      </button>
      <p className="text-center text-sm text-mut">or with email</p>

      <form className="grid gap-3" onSubmit={submit}>
        {mode === "up" ? (
          <label className="grid gap-1.5 font-medium">Your name
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} />
          </label>
        ) : null}
        <label className="grid gap-1.5 font-medium">Email
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="grid gap-1.5 font-medium">Password
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={8} />
          {mode === "up" ? <span className="text-sm font-normal text-mut">At least 8 characters</span> : null}
        </label>
        {mode === "up" ? (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 size-5 flex-none accent-[var(--color-btn)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>{CONSENT_TEXT}</span>
          </label>
        ) : null}
        {error ? <p className="note" role="alert">{error}</p> : null}
        {info ? <p className="note" role="status">{info}</p> : null}
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
        </button>
      </form>
    </Shell>
  );
}

function Consent({ id, name, onDone }: { id: string; name: string | null; onDone: () => Promise<void> }) {
  const a = useAuth();
  const [n, setN] = useState(name ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb || !agree) return setError("Tick the box to agree before you continue.");
    setBusy(true);
    try {
      await giveConsent(sb, id, n);
      await onDone();
    } catch (err) {
      setError(authMessage(err));
      setBusy(false);
    }
  };

  return (
    <Shell title="One last step">
      <form className="grid gap-4" onSubmit={save}>
        <label className="grid gap-1.5 font-medium">Your name
          <input className="field" value={n} onChange={(e) => setN(e.target.value)} autoComplete="name" required maxLength={80} />
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 size-5 flex-none accent-[var(--color-btn)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>{CONSENT_TEXT}</span>
        </label>
        {error ? <p className="note" role="alert">{error}</p> : null}
        <button type="submit" className="btn" disabled={busy}>{busy ? "One moment…" : "Agree and continue"}</button>
        <button type="button" className="text-sm font-semibold text-mut underline-offset-4 hover:underline" onClick={() => void a.signOut()}>
          Not you? Sign out
        </button>
      </form>
    </Shell>
  );
}

/** Google's "G" in its own colours. */
function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
