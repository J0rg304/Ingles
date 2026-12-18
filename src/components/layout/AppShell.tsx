"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookCheck,
  BookOpen,
  Brain,
  Flame,
  Headphones,
  LayoutDashboard,
  MessageSquare,
  Moon,
  PenTool,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { CEFR_INFO } from "@/lib/storage";
import { SettingsModal } from "./SettingsModal";
import { TutorChatDrawer } from "../tutor/TutorChatDrawer";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", shortLabel: "Inicio", icon: LayoutDashboard },
  { href: "/reading", label: "Reading", shortLabel: "Reading", icon: BookOpen },
  { href: "/listening", label: "Listening", shortLabel: "Listen", icon: Headphones },
  { href: "/writing", label: "Writing", shortLabel: "Writing", icon: PenTool },
  { href: "/grammar", label: "Gramática", shortLabel: "Gram.", icon: BookCheck },
  { href: "/vocabulary", label: "Vocabulario", shortLabel: "Vocab", icon: Brain },
  { href: "/roleplay", label: "Roleplay", shortLabel: "Roleplay", icon: MessageSquare },
];

function ThemeToggleButton({
  theme,
  onToggle,
}: {
  theme: "light" | "dark";
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      aria-label={
        theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
      }
      title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-amber-300"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    profile,
    isHydrated,
    theme,
    toggleTheme,
    soundEnabled,
    toggleSound,
    setSettingsOpen,
    toast,
  } = useApp();

  const showFullNav = isHydrated && profile.hasCompletedPlacement;
  const levelInfo = CEFR_INFO[profile.level] || CEFR_INFO.A1;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {!showFullNav ? (
        <>
          <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Fluent
                    <span className="text-indigo-600 dark:text-indigo-400">
                      AI
                    </span>
                  </span>
                  <span className="ml-2 hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300 sm:inline-block">
                    Tutor Adaptativo
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-2">
                <ThemeToggleButton theme={theme} onToggle={toggleTheme} />
                <button
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Ajustes / Nivel
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-5xl px-4 py-8 pb-24">
            {children}
          </main>
        </>
      ) : (
        <div className="mx-auto flex min-h-screen max-w-[1440px]">
          {/* Desktop Sidebar */}
          <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white px-4 py-6 dark:border-slate-800 dark:bg-slate-900 md:flex">
            <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Fluent
                  <span className="text-indigo-600 dark:text-indigo-400">
                    AI
                  </span>
                </div>
                <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Tu tutor personal
                </div>
              </div>
            </Link>

            {/* Level & Streak Card */}
            <div className="mb-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300`}
                >
                  Nivel {profile.level}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 dark:text-orange-400">
                  <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                  {profile.streak}d
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span className="font-medium">{levelInfo.nameEs}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                  <Zap className="h-3 w-3" />
                  {profile.xp} XP
                </span>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Bottom Settings */}
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                onClick={() => setSettingsOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <SlidersHorizontal className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                Cambiar nivel / Ajustes
              </button>
            </div>
          </aside>

          {/* Main Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Persistent Top Bar (Desktop & Mobile) */}
            <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-8">
              <div className="flex items-center gap-2.5 md:hidden">
                <Link href="/" className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white">
                    Fluent
                    <span className="text-indigo-600 dark:text-indigo-400">
                      AI
                    </span>
                  </span>
                </Link>
              </div>

              <div className="hidden items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 md:flex">
                <span>
                  {NAV_ITEMS.find((n) =>
                    n.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(n.href)
                  )?.label || "FluentAI"}
                </span>
                <span>·</span>
                <span className="text-indigo-600 dark:text-indigo-400">
                  MCER {profile.level}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-600 dark:bg-orange-950/60 dark:text-orange-400 md:hidden">
                  <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                  {profile.streak}
                </span>

                <button
                  onClick={toggleSound}
                  title={
                    soundEnabled
                      ? "Silenciar efectos de sonido"
                      : "Activar efectos de sonido"
                  }
                  aria-label="Alternar sonidos"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  )}
                </button>

                <ThemeToggleButton theme={theme} onToggle={toggleTheme} />

                <button
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  aria-label="Ajustes"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Nivel {profile.level}</span>
                </button>
              </div>
            </header>

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-28 sm:px-8 sm:py-8">
              {children}
            </main>
          </div>

          {/* Mobile Bottom Navigation */}
          <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1 text-[10px] font-semibold ${
                    active
                      ? "bg-indigo-50/80 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="w-full truncate text-center">
                    {item.shortLabel}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      <TutorChatDrawer />
      <SettingsModal />

      {toast && (
        <div
          key={toast.id}
          className={`fixed left-1/2 top-16 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold shadow-lg backdrop-blur-md transition-all ${
            toast.tone === "xp"
              ? "border-indigo-300 bg-indigo-600 text-white shadow-indigo-600/25"
              : toast.tone === "success"
                ? "border-emerald-300 bg-emerald-600 text-white shadow-emerald-600/25"
                : "border-slate-200 bg-white/95 text-slate-800 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-100"
          }`}
        >
          <Zap className="h-3.5 w-3.5 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
