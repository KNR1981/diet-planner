"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { adminOverview, type AdminRow } from "@/lib/account";
import { targets } from "@/lib/nutrition";
import { label } from "@/lib/options";
import { supabase } from "@/lib/supabaseClient";
import type { DayLog, Profile } from "@/lib/types";
import { useAccountGate } from "@/lib/useProfile";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
const DAY = 864e5;

export default function AdminPage() {
  const ok = useAccountGate();
  const a = useAuth();
  if (a.status === "off") return <p className="card p-6 text-mut">Accounts aren&rsquo;t set up in this copy of the app.</p>;
  if (!ok || !a.account) return <p className="py-16 text-center text-mut">Loading…</p>;
  if (!a.account.isAdmin) {
    return (
      <div className="mx-auto max-w-md py-6">
        <h1 className="h1">Admin only</h1>
        <p className="mt-2 text-mut">This page is for the Diet Planner admin.</p>
      </div>
    );
  }
  return <Admin />;
}

function Admin() {
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const [now, setNow] = useState(() => Date.now());
  const [loads, setLoads] = useState(0); // bump to load again

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let live = true;
    adminOverview(sb).then(
      (r) => live && (setRows(r), setError(null), setNow(Date.now())),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [loads]);
  const load = () => setLoads((n) => n + 1);

  const shown = useMemo(() => {
    const w = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => !w || `${r.member_code} ${r.name ?? ""} ${r.email ?? ""}`.toLowerCase().includes(w));
  }, [rows, q]);

  const stats = rows && [
    { l: "People", v: rows.length },
    { l: "Active in 7 days", v: rows.filter((r) => r.last_sign_in_at && now - Date.parse(r.last_sign_in_at) < 7 * DAY).length },
    { l: "New in 7 days", v: rows.filter((r) => now - Date.parse(r.created_at) < 7 * DAY).length },
    { l: "Finished setup", v: rows.filter((r) => r.data?.profile).length },
  ];

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="h1 mt-1.5">People and sign-ins</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-alt" onClick={load}>Refresh</button>
          <button type="button" className="btn" disabled={!rows?.length} onClick={() => rows && downloadCsv(rows)}>Download CSV</button>
        </div>
      </div>

      {error ? <p className="note" role="alert">Couldn&rsquo;t load the list: {error}</p> : null}

      {stats ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.l} className="card p-4">
              <p className="font-display text-3xl font-bold">{s.v}</p>
              <p className="text-sm text-mut">{s.l}</p>
            </div>
          ))}
        </div>
      ) : null}

      <label className="grid gap-1.5 font-medium">
        Find a person
        <input type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Member code, name or email" />
      </label>

      {!rows && !error ? <p className="text-mut">Loading…</p> : null}
      {rows && !shown.length ? <p className="card p-5 text-mut">{rows.length ? "No one matches that search." : "No one has signed up yet."}</p> : null}

      <ul className="grid gap-3">
        {shown.map((r) => (
          <li key={r.id} className="card overflow-hidden">
            <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}
              className="grid w-full gap-1 p-4 text-left hover:bg-card sm:grid-cols-[9rem_1fr_auto] sm:items-center sm:gap-4">
              <span className="font-mono text-lg font-bold tracking-wider text-leaf">{r.member_code}</span>
              <span className="min-w-0">
                <b className="block truncate font-semibold">{r.name || "No name"}</b>
                <span className="block truncate text-sm text-mut">{r.email} · {r.provider === "google" ? "Google" : "Email"}</span>
              </span>
              <span className="text-sm text-mut sm:text-right">
                {r.sign_ins} sign-in{r.sign_ins === 1 ? "" : "s"}{r.last_device ? ` · last on ${r.last_device}` : ""}
                <span className="block">Last: {fmt(r.last_sign_in_at)}</span>
              </span>
            </button>
            {open === r.id ? <Details r={r} /> : null}
          </li>
        ))}
      </ul>
      <p className="text-xs text-mut">Only people who agreed to the privacy notice are shown with their data. Handle it with care and delete it when someone asks.</p>
    </div>
  );
}

function Details({ r }: { r: AdminRow }) {
  const p = r.data?.profile as Profile | null | undefined;
  const days = Object.values((r.data?.days ?? {}) as Record<string, DayLog>).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 14);
  const t = p ? safeTargets(p) : null;
  return (
    <div className="grid gap-4 border-t border-line p-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <Item k="Joined" v={fmt(r.created_at)} />
        <Item k="Agreed to privacy notice" v={fmt(r.consent_at)} />
        <Item k="Data last saved" v={fmt(r.data_updated_at)} />
        <Item k="Sign-in method" v={r.provider === "google" ? "Google" : "Email and password"} />
      </dl>
      {p ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <Item k="Sex, age" v={`${p.sex === "f" ? "Female" : "Male"}, ${p.age}`} />
          <Item k="Height, weight" v={`${p.h} cm, ${p.w} kg`} />
          <Item k="Goal" v={label("goal", p.goal)} />
          <Item k="Diet" v={label("diet", p.diet)} />
          <Item k="Daily target" v={t ? `${t.kcal} kcal · ${t.protein} g protein` : "—"} />
          <Item k="Health" v={(p.health ?? []).length ? (p.health ?? []).map((h) => label("health", h)).join(", ") : "None ticked"} />
          <Item k="Avoids" v={(p.avoid ?? []).length ? p.avoid.join(", ") : "Nothing"} />
          <Item k="Plan" v={`${p.days} days`} />
        </dl>
      ) : (
        <p className="text-sm text-mut">Hasn&rsquo;t finished setup yet.</p>
      )}
      {days.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="text-mut">
              <tr><th className="py-1.5 font-semibold">Day</th><th className="font-semibold">Eaten</th><th className="font-semibold">Protein</th><th className="font-semibold">Meals ticked</th><th className="font-semibold">Workouts</th></tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="py-1.5">{d.date}</td>
                  <td>{Math.round(sum(d.food, "kcal"))} kcal</td>
                  <td>{Math.round(sum(d.food, "protein"))} g</td>
                  <td>{d.ate.length}{d.plan ? ` of ${d.plan.meals.length}` : ""}</td>
                  <td>{d.moves.length ? `${d.moves.length} · ${Math.round(sum(d.moves, "kcal"))} kcal` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-mut">No days logged yet.</p>
      )}
    </div>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-mut">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  );
}

const sum = <T,>(a: T[], k: keyof T) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);

function safeTargets(p: Profile) {
  try {
    return targets(p);
  } catch {
    return null;
  }
}

function downloadCsv(rows: AdminRow[]) {
  const head = ["member_code", "name", "email", "sign_in_method", "joined", "last_sign_in", "sign_ins", "last_device", "consent", "sex", "age", "height_cm", "weight_kg", "goal", "diet", "days_logged"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) => {
    const p = r.data?.profile as Profile | null | undefined;
    return [r.member_code, r.name, r.email, r.provider, r.created_at, r.last_sign_in_at, r.sign_ins, r.last_device, r.consent_at,
      p?.sex, p?.age, p?.h, p?.w, p?.goal, p?.diet, Object.keys(r.data?.days ?? {}).length].map(esc).join(",");
  });
  const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `diet-planner-people-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
