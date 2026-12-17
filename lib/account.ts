/**
 * Accounts and sync, shared by the web and phone apps. Each app passes in its
 * own Supabase client; this file never creates one. Saved data is one JSON
 * document per person (public.user_data), so web and phone show the same day.
 */
import type { SupabaseClient as Client } from "@supabase/supabase-js";
import type { DayLog, Profile } from "./types";

/**
 * Only the parts used here, so the phone app (which has its own copy of the
 * library) can pass its client too.
 */
type SupabaseClient = Pick<Client, "from" | "rpc" | "auth">;

export interface SavedData {
  profile: Profile | null;
  days: Record<string, DayLog>;
}

export interface Account {
  id: string;
  email: string | null;
  name: string | null;
  memberCode: string;
  consentAt: string | null;
  isAdmin: boolean;
}

/** Shown beside the "I agree" box when signing up and before first use. */
export const CONSENT_TEXT =
  "I am 18 or older. I agree that my setup (age, height, weight, goal, diet and health choices) and my food and workout logs are saved to my account so I can use them on any device, and that the Diet Planner admin can see them to support me and improve the app. I can ask for my account and data to be deleted at any time.";

export async function fetchAccount(sb: SupabaseClient): Promise<Account | null> {
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return null;
  const [{ data: p }, { data: admin }] = await Promise.all([
    sb.from("profiles").select("member_code, name, email, consent_at").eq("id", u.user.id).maybeSingle(),
    sb.rpc("is_admin"),
  ]);
  if (!p) return null;
  return { id: u.user.id, email: p.email ?? u.user.email ?? null, name: p.name, memberCode: p.member_code, consentAt: p.consent_at, isAdmin: admin === true };
}

export async function giveConsent(sb: SupabaseClient, id: string, name?: string) {
  const patch: Record<string, string> = { consent_at: new Date().toISOString() };
  if (name?.trim()) patch.name = name.trim().slice(0, 80);
  const { error } = await sb.from("profiles").update(patch).eq("id", id);
  if (error) throw error;
}

export async function recordLogin(sb: SupabaseClient, id: string, device: "web" | "phone") {
  await sb.from("login_events").insert({ user_id: id, device });
}

/** Turns sign-in errors into plain words. */
export function authMessage(err: unknown): string {
  const m = (err as { message?: string })?.message ?? String(err);
  if (/invalid login credentials/i.test(m)) return "That email and password don't match. Check them, or sign up if you're new.";
  if (/already registered|already been registered/i.test(m)) return "There's already an account with this email. Sign in instead.";
  if (/email not confirmed/i.test(m)) return "Confirm your email first: open the link we sent you, then sign in.";
  if (/password should be at least|weak password/i.test(m)) return "Use a password of at least 8 characters.";
  if (/rate limit|too many/i.test(m)) return "Too many tries. Wait a minute and try again.";
  if (/fetch|network/i.test(m)) return "Can't reach the server. Check the internet connection and try again.";
  return m;
}

// Sync ------------------------------------------------------------------------

const isEmpty = (d: SavedData) => !d.profile && !Object.keys(d.days).length;

/**
 * Combine what this device has with the account's copy. The account wins for
 * the setup and for any day both have; days only this device has are kept, so
 * nothing logged before signing in is lost.
 */
export function mergeSaved(local: SavedData, remote: SavedData | null): SavedData {
  if (!remote || isEmpty(remote)) return local;
  return { profile: remote.profile ?? local.profile, days: { ...local.days, ...remote.days } };
}

export interface Remote { data: SavedData | null; updatedAt: string | null }

export async function pullData(sb: SupabaseClient, id: string): Promise<Remote> {
  const { data, error } = await sb.from("user_data").select("data, updated_at").eq("user_id", id).maybeSingle();
  if (error) throw error;
  if (!data) return { data: null, updatedAt: null };
  const d = data.data as Partial<SavedData>;
  return { data: { profile: d.profile ?? null, days: d.days ?? {} }, updatedAt: data.updated_at };
}

export async function pushData(sb: SupabaseClient, id: string, saved: SavedData): Promise<string> {
  const updatedAt = new Date().toISOString();
  const { error } = await sb.from("user_data").upsert({ user_id: id, data: saved, updated_at: updatedAt });
  if (error) throw error;
  return updatedAt;
}

/**
 * Keeps one device in step with the account. The app supplies how to read and
 * replace its local data and how to hear about local changes.
 */
export function startSync(opts: {
  sb: SupabaseClient;
  userId: string;
  read: () => SavedData;
  replace: (d: SavedData) => void;
  onLocalChange: (fn: () => void) => () => void;
}): { ready: Promise<void>; refresh: () => Promise<void>; stop: () => void } {
  const { sb, userId, read, replace } = opts;
  let lastSeen: string | null = null; // updated_at of the copy this device last matched
  let timer: ReturnType<typeof setTimeout> | null = null;
  let dirty = false;
  let stopped = false;

  const push = async () => {
    timer = null;
    if (stopped) return;
    try {
      lastSeen = await pushData(sb, userId, read());
      dirty = false;
    } catch {
      dirty = true; // try again on the next change or refresh
    }
  };

  const refresh = async () => {
    if (stopped) return;
    if (dirty) return push();
    try {
      const r = await pullData(sb, userId);
      if (r.updatedAt && r.updatedAt !== lastSeen && r.data) {
        replace(mergeSaved(read(), r.data));
        lastSeen = r.updatedAt;
      }
    } catch {
      /* offline: keep using this device's copy */
    }
  };

  const first = (async () => {
    try {
      const r = await pullData(sb, userId);
      const merged = mergeSaved(read(), r.data);
      if (r.data) replace(merged);
      lastSeen = r.updatedAt;
      // Upload when the account was empty or this device added days it lacked.
      if (!r.data || Object.keys(merged.days).length !== Object.keys(r.data.days).length) await push();
    } catch {
      dirty = true;
    }
  })();

  const off = opts.onLocalChange(() => {
    dirty = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void first.then(push), 1500);
  });

  return {
    ready: first,
    refresh: () => first.then(refresh),
    stop: () => {
      stopped = true;
      off();
      if (timer) clearTimeout(timer);
    },
  };
}

// Admin -------------------------------------------------------------------------

export interface AdminRow {
  id: string;
  member_code: string;
  name: string | null;
  email: string | null;
  provider: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  sign_ins: number;
  last_device: string | null;
  consent_at: string | null;
  data: Partial<SavedData> | null;
  data_updated_at: string | null;
}

export async function adminOverview(sb: SupabaseClient): Promise<AdminRow[]> {
  const { data, error } = await sb.rpc("admin_overview");
  if (error) throw error;
  return (data ?? []) as AdminRow[];
}
