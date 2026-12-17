"use client";

/**
 * Local persistence for now (same shape as the prototype). Everything goes
 * through `useStore` / `update`, so swapping in Supabase later means changing
 * this file only.
 */
import { useSyncExternalStore } from "react";
import type { DayLog, Profile } from "./types";

const KEY = "dietplanner.v1";
const KEEP_DAYS = 30;

export interface Saved {
  profile: Profile | null;
  days: Record<string, DayLog>;
}

let cache: Saved | null = null;
const listeners = new Set<() => void>();

function load(): Saved {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { profile: o.profile ?? null, days: o.days ?? {} };
  } catch {
    return { profile: null, days: {} };
  }
}

function getSnapshot(): Saved {
  return (cache ??= load());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = load();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** null while rendering on the server / before hydration. */
export function useStore(): Saved | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/** Changes made on this device (not ones arriving from the account), for syncing. */
const changeListeners = new Set<() => void>();
export function onLocalChange(fn: () => void) {
  changeListeners.add(fn);
  return () => void changeListeners.delete(fn);
}

function save(next: Saved) {
  const keys = Object.keys(next.days).sort();
  while (keys.length > KEEP_DAYS) delete next.days[keys.shift()!];
  cache = { ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* private mode or full storage: keep working in memory */
  }
  listeners.forEach((l) => l());
}

export function update(fn: (s: Saved) => Saved) {
  save(fn(getSnapshot()));
  changeListeners.forEach((l) => l());
}

/** The current data, for syncing. */
export const readSaved = (): Saved => getSnapshot();
/** Replace everything with the account's copy (does not count as a local change). */
export const replaceSaved = (next: Saved) => save(structuredClone(next));
/** Forget this device's copy, e.g. on signing out. */
export const clearSaved = () => save({ profile: null, days: {} });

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
  update((s) => ({ ...s, days: { ...s.days, [date]: fn(structuredClone(getDay(s, date))) } }));
}
