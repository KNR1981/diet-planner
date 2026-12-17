/**
 * Phone version of lib/store.ts: the same data shape, saved with AsyncStorage
 * instead of localStorage, so the screens work the same way as on the website.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import type { DayLog, Profile } from "@shared/types";

const KEY = "dietplanner.v1";
const KEEP_DAYS = 30;

export interface Saved {
  profile: Profile | null;
  days: Record<string, DayLog>;
}

let cache: Saved | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const o = raw ? JSON.parse(raw) : {};
      cache = { profile: o.profile ?? null, days: o.days ?? {} };
    })
    .catch(() => {
      cache = { profile: null, days: {} };
    })
    .finally(emit);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!cache) load();
  return () => listeners.delete(fn);
}

/** null until the saved data has been read from the phone. */
export function useStore(): Saved | null {
  return useSyncExternalStore(subscribe, () => cache, () => null);
}

/** Changes made on this phone (not ones arriving from the account), for syncing. */
const changeListeners = new Set<() => void>();
export function onLocalChange(fn: () => void) {
  changeListeners.add(fn);
  return () => void changeListeners.delete(fn);
}

function save(next: Saved) {
  const keys = Object.keys(next.days).sort();
  while (keys.length > KEEP_DAYS) delete next.days[keys.shift()!];
  cache = { ...next };
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(cache)).catch(() => {
    /* storage full: keep working in memory */
  });
}

export function update(fn: (s: Saved) => Saved) {
  save(fn(cache ?? { profile: null, days: {} }));
  changeListeners.forEach((l) => l());
}

/** Resolves once the saved data has been read from the phone. */
export function ready(): Promise<void> {
  if (cache) return Promise.resolve();
  load();
  return loading!.then(() => undefined);
}

/** The current data, for syncing. */
export const readSaved = (): Saved => cache ?? { profile: null, days: {} };
/** Replace everything with the account's copy (does not count as a local change). */
export const replaceSaved = (next: Saved) => save(clone(next));
/** Forget this phone's copy, e.g. on signing out. */
export const clearSaved = () => save({ profile: null, days: {} });

/** Deep copy of plain saved data. */
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function emptyDay(date: string): DayLog {
  return { date, plan: null, food: [], moves: [], ate: [] };
}

export function getDay(s: Saved, date: string): DayLog {
  return s.days[date] ?? emptyDay(date);
}

export function updateDay(date: string, fn: (d: DayLog) => DayLog) {
  update((s) => ({ ...s, days: { ...s.days, [date]: fn(clone(getDay(s, date))) } }));
}

/** Clears everything saved on this phone (used by "Start over"). */
export function resetAll() {
  update(() => ({ profile: null, days: {} }));
}
