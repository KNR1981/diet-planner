import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import Link from "next/link";
import { AuthProvider } from "@/components/AuthProvider";
import { BottomNav, SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Diet planner",
  description: "Free, photo-first meal plans for Indian home cooking: your calories, your plate, your day.",
  applicationName: "Diet Planner",
  // Opens full-screen, like an app, when added to the iPhone Home Screen.
  appleWebApp: { capable: true, title: "Diet Planner", statusBarStyle: "black" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7f0" },
    { media: "(prefers-color-scheme: dark)", color: "#14110d" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-base leading-relaxed">
        <AuthProvider>
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 pt-6">{children}</main>
        <footer className="pb-24 md:pb-0">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-5 text-sm text-mut">
            <p>Calories and macros are estimates, not medical advice.</p>
            <Link href="/credits" className="font-semibold text-leaf underline-offset-4 hover:underline">Photo credits</Link>
          </div>
        </footer>
        <BottomNav />
        </AuthProvider>
      </body>
    </html>
  );
}
