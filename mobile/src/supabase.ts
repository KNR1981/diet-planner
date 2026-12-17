/**
 * The phone's Supabase client. URL and publishable key come from mobile/.env.local
 * (EXPO_PUBLIC_*); they are public by design, and Row Level Security decides
 * what each person can read. Without them the app runs on this phone only.
 */
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const authEnabled = Boolean(url && key);

export const supabase: SupabaseClient | null = authEnabled
  ? createClient(url!, key!, {
      auth: { storage: AsyncStorage, flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

// Refresh the sign-in only while the app is on screen.
if (supabase) {
  AppState.addEventListener("change", (s) => {
    if (s === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
