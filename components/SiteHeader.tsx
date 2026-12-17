"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { label } from "@/lib/options";
import { useStore } from "@/lib/store";
import { useAuth } from "./AuthProvider";
import { Icon, Logo, type IconName } from "./Icon";

const TABS: { href: string; l: string; s?: string; icon: IconName; desktopOnly?: boolean }[] = [
  { href: "/today", l: "Today", icon: "today" },
  { href: "/plan", l: "Meal plan", s: "Plan", icon: "plan" },
  { href: "/recipes", l: "Recipes", icon: "book" },
  { href: "/scan", l: "Scan food", s: "Scan", icon: "scan" },
  { href: "/workout", l: "Workout", icon: "workout" },
  { href: "/onboarding", l: "My setup", s: "Setup", icon: "setup", desktopOnly: true },
];

const isOn = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** Sticky top bar; on desktop it carries the tabs, on phones they move to the bottom bar. */
export function SiteHeader() {
  const path = usePathname();
  const p = useStore()?.profile;
  const signedIn = useAuth().status === "signed_in";
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="whitespace-nowrap font-display text-xl font-bold tracking-tight">
            Diet <span className="text-leaf">planner</span>
          </span>
        </Link>
        {p ? (
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {TABS.map((t) => {
              const on = isOn(path, t.href);
              return (
                <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-[15px] font-semibold transition ${on ? "bg-btn text-btn-ink" : "text-mut hover:bg-card hover:text-ink"}`}>
                  <Icon name={t.icon} className="size-[18px]" />
                  {t.l}
                </Link>
              );
            })}
          </nav>
        ) : null}
        {p ? (
          <Link href="/onboarding" aria-label="Edit my setup" className="flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-tint-leaf px-3 text-[13px] font-semibold text-leaf md:hidden">
            {label("diet", p.diet)}
            <Icon name="setup" className="size-4" />
          </Link>
        ) : null}
        {signedIn ? (
          <Link href="/account" aria-label="My account" aria-current={isOn(path, "/account") ? "page" : undefined}
            className="grid size-10 flex-none place-items-center rounded-full bg-tint-leaf text-leaf transition hover:brightness-95">
            <Icon name="user" className="size-5" />
          </Link>
        ) : null}
      </div>
    </header>
  );
}

/** App-style tab bar for phones. */
export function BottomNav() {
  const path = usePathname();
  const p = useStore()?.profile;
  if (!p) return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.filter((t) => !t.desktopOnly).map((t) => {
          const on = isOn(path, t.href);
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${on ? "text-leaf" : "text-mut"}`}>
                <Icon name={t.icon} className="size-6" />
                {t.s ?? t.l}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}