"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookCheck,
  BookmarkCheck,
  BookOpen,
  Brain,
  CalendarDays,
  CheckCircle2,
  Flame,
  Headphones,
  History,
  MessageSquare,
  PenTool,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { CEFR_INFO, getLevelProgress, getLocalDateString } from "@/lib/storage";
import { ActivityLog } from "@/types";

const MODULES = [
  {
    href: "/reading",
    title: "Reading Adaptativo",
    subtitle: "Tema libre + preguntas test + respuesta escrita IA",
    badge: "+45 XP",
    icon: BookOpen,
    accent:
      "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900",
    hoverBorder: "hover:border-emerald-300 dark:hover:border-emerald-700",
  },
  {
    href: "/listening",
    title: "Listening Interactivo",
    subtitle: "Audio US/UK, test y preguntas escritas corregidas",
    badge: "+45 XP",
    icon: Headphones,
    accent:
      "bg-sky-50 text-sky-600 border-sky-200 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-900",
    hoverBorder: "hover:border-sky-300 dark:hover:border-sky-700",
  },
  {
    href: "/writing",
    title: "Writing con IA",
    subtitle: "Redacta sobre cualquier tema con nota /10 y corrección",
    badge: "+55 XP",
    icon: PenTool,
    accent:
      "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-900",
    hoverBorder: "hover:border-rose-300 dark:hover:border-rose-700",
  },
  {
    href: "/grammar",
    title: "Gramática Aplicada",
    subtitle: "Reglas con ejemplos, test y 3 frases corregidas por IA",
    badge: "+50 XP",
    icon: BookCheck,
    accent:
      "bg-teal-50 text-teal-600 border-teal-200 dark:bg-teal-950/60 dark:text-teal-400 dark:border-teal-900",
    hoverBorder: "hover:border-teal-300 dark:hover:border-teal-700",
  },
  {
    href: "/vocabulary",
    title: "Vocabulario & Frases IA",
    subtitle: "Flashcards STT, huecos, frases con IA y Banco CSV",
    badge: "+45 XP",
    icon: Brain,
    accent:
      "bg-violet-50 text-violet-600 border-violet-200 dark:bg-violet-950/60 dark:text-violet-400 dark:border-violet-900",
    hoverBorder: "hover:border-violet-300 dark:hover:border-violet-700",
  },
  {
    href: "/roleplay",
    title: "Roleplay Conversación",
    subtitle: "Escenarios libres con voz STT y Feedback del Profesor",
    badge: "+25 XP / turno",
    icon: MessageSquare,
    accent:
      "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-900",
    hoverBorder: "hover:border-amber-300 dark:hover:border-amber-700",
  },
];

const HISTORY_FILTERS: { id: "all" | ActivityLog["module"]; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "reading", label: "Reading" },
  { id: "listening", label: "Listening" },
  { id: "writing", label: "Writing" },
  { id: "grammar", label: "Gramática" },
  { id: "vocabulary", label: "Vocabulario" },
  { id: "roleplay", label: "Roleplay" },
];

const MODULE_BADGE_ES: Record<ActivityLog["module"], string> = {
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  grammar: "Gramática",
  vocabulary: "Vocabulario",
  roleplay: "Roleplay",
  placement: "Test Inicial",
};

const WEEKDAY_SHORT = ["D", "L", "M", "X", "J", "V", "S"];

export function Dashboard() {
  const { profile, setSettingsOpen, openTutorWithPrompt } = useApp();
  const [historyFilter, setHistoryFilter] = useState<"all" | ActivityLog["module"]>("all");

  const levelInfo = CEFR_INFO[profile.level] || CEFR_INFO.A1;
  const progress = getLevelProgress(profile.level, profile.xp);
  const dailyPct = Math.min(
    100,
    Math.round((profile.dailyCompleted / Math.max(1, profile.dailyGoal)) * 100)
  );

  const last7Days = useMemo(() => {
    const studySet = new Set(profile.studyDates || []);
    if (profile.lastStudyDate) studySet.add(profile.lastStudyDate);
    const today = new Date();
    const list: { dateKey: string; label: string; active: boolean; isToday: boolean }[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = getLocalDateString(d);
      list.push({
        dateKey: key,
        label: WEEKDAY_SHORT[d.getDay()],
        active: studySet.has(key),
        isToday: offset === 0,
      });
    }
    return list;
  }, [profile.studyDates, profile.lastStudyDate]);

  const moduleStats = useMemo(() => {
    const keys = [
      { id: "reading", label: "Reading", bar: "bg-emerald-500" },
      { id: "listening", label: "Listening", bar: "bg-sky-500" },
      { id: "writing", label: "Writing", bar: "bg-rose-500" },
      { id: "grammar", label: "Gramática", bar: "bg-teal-500" },
      { id: "vocabulary", label: "Vocabulario", bar: "bg-violet-500" },
      { id: "roleplay", label: "Roleplay", bar: "bg-amber-500" },
    ] as const;

    return keys.map((k) => {
      const logs = profile.recentActivities.filter((a) => a.module === k.id);
      const scored = logs.filter((a) => typeof a.score === "number");
      const avg =
        scored.length > 0
          ? Math.round(
              scored.reduce((s, a) => s + (a.score || 0), 0) / scored.length
            )
          : null;
      return {
        ...k,
        count: logs.length,
        avg,
      };
    });
  }, [profile.recentActivities]);

  const filteredActivities = useMemo(() => {
    if (historyFilter === "all") return profile.recentActivities;
    return profile.recentActivities.filter((a) => a.module === historyFilter);
  }, [profile.recentActivities, historyFilter]);

  const masteredCount = profile.savedVocabulary.filter((w) => w.mastered).length;
  const vocabMasteryPct =
    profile.savedVocabulary.length > 0
      ? Math.round((masteredCount / profile.savedVocabulary.length) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Hero Summary Card */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-3 lg:items-center">
          <div className="space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Nivel {profile.level} — {levelInfo.nameEs}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                Racha: {profile.streak} {profile.streak === 1 ? "día" : "días"}
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              ¡Bienvenido de vuelta a FluentAI!
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {levelInfo.descriptionEs}
            </p>

            {/* Level Progress Bar */}
            <div className="pt-2">
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-200">
                  {progress.nextLevel
                    ? `Progreso hacia nivel ${progress.nextLevel}`
                    : "Maestría en nivel C1"}
                </span>
                <span className="text-indigo-600 dark:text-indigo-400">
                  {progress.percent}% ·{" "}
                  {progress.nextLevel
                    ? `faltan ${progress.xpToNext} XP`
                    : `${profile.xp} XP totales`}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${levelInfo.accentGradient} transition-all duration-500`}
                  style={{ width: `${Math.max(6, progress.percent)}%` }}
                />
              </div>
            </div>

            {/* 7-day Weekly Streak */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                <CalendarDays className="h-3.5 w-3.5 text-indigo-500" />
                Últimos 7 días:
              </span>
              <div className="flex items-center gap-1.5">
                {last7Days.map((day) => (
                  <div
                    key={day.dateKey}
                    title={day.dateKey}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition ${
                      day.active
                        ? "bg-emerald-500 text-white shadow-xs"
                        : day.isToday
                          ? "border-2 border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                    }`}
                  >
                    {day.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Goal & Quick Stats */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Meta diaria
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  <Zap className="h-3.5 w-3.5" />
                  {profile.xp} XP
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {profile.dailyCompleted}
                </span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  / {profile.dailyGoal} actividades hoy
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>

            <button
              onClick={() =>
                openTutorWithPrompt(
                  `Hola Profe, estoy en nivel ${profile.level}. ¿Qué me recomiendas practicar hoy?`
                )
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Pedir consejo al Profe
            </button>
          </div>
        </div>
      </section>

      {/* Activity Modules Grid */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Módulos de aprendizaje adaptativo
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elige cualquier tema libre para practicar en nivel{" "}
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {profile.level}
              </span>
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className={`group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-card dark:border-slate-800 dark:bg-slate-900 ${mod.hoverBorder}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${mod.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {mod.badge}
                  </span>
                </div>

                <div className="mt-4">
                  <h3 className="flex items-center justify-between text-base font-bold text-slate-900 dark:text-white">
                    <span>{mod.title}</span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {mod.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Visual Analytics + Placement Profile + Vocab Bank */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Detailed Visual Statistics */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Estadísticas de rendimiento
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {profile.recentActivities.length} sesiones
            </span>
          </div>

          <div className="space-y-3">
            {moduleStats.map((st) => {
              const barPct =
                st.avg !== null ? st.avg : Math.min(100, st.count * 25);
              return (
                <div key={st.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {st.label}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {st.count} {st.count === 1 ? "práctica" : "prácticas"}
                      {st.avg !== null ? ` · ${st.avg}%` : ""}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${st.bar} transition-all duration-500`}
                      style={{
                        width: `${Math.max(st.count > 0 ? 12 : 4, barPct)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span>Dominio del Banco</span>
              <span className="text-violet-600 dark:text-violet-400">
                {masteredCount}/{profile.savedVocabulary.length} ({vocabMasteryPct}
                %)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-violet-600 dark:bg-violet-400"
                style={{ width: `${vocabMasteryPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Placement Profile */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Tu perfil diagnóstico
            </h2>
            <button
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3 w-3" />
              Ajustar
            </button>
          </div>

          {profile.placementResult ? (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {profile.placementResult.summary}
              </p>

              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/30">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Fortalezas
                  </div>
                  <ul className="space-y-1 text-xs text-emerald-900/90 dark:text-emerald-200/90">
                    {profile.placementResult.strengths
                      .slice(0, 2)
                      .map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>{s}</span>
                        </li>
                      ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-amber-50/70 p-3.5 dark:bg-amber-950/30">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-300">
                    <Target className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    A reforzar
                  </div>
                  <ul className="space-y-1 text-xs text-amber-950/90 dark:text-amber-200/90">
                    {profile.placementResult.weaknesses
                      .slice(0, 2)
                      .map((w, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{w}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              Seleccionaste el nivel <strong>{profile.level}</strong>{" "}
              manualmente. Puedes hacer el Test de Diagnóstico en cualquier
              momento desde{" "}
              <button
                onClick={() => setSettingsOpen(true)}
                className="font-semibold text-indigo-600 underline dark:text-indigo-400"
              >
                Ajustes
              </button>
              .
            </div>
          )}
        </div>

        {/* Vocabulary Bank Preview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Banco de Vocabulario
              </h2>
            </div>
            <Link
              href="/vocabulary"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Ver todo ({profile.savedVocabulary.length})
            </Link>
          </div>

          {profile.savedVocabulary.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {profile.savedVocabulary.slice(0, 8).map((w) => (
                <Link
                  key={w.id}
                  href="/vocabulary"
                  className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50/60 px-3 py-1 text-xs font-semibold text-violet-800 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
                >
                  <span>{w.word}</span>
                  <span className="text-violet-400">·</span>
                  <span className="font-normal text-violet-700 dark:text-violet-400">
                    {w.definitionEs}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
              Guarda vocabulario difícil desde <strong>Reading</strong> o{" "}
              <strong>Vocabulario</strong> para repasarlo con audio, practicar
              tu pronunciación y exportarlo a Anki (CSV).
            </p>
          )}
        </div>
      </section>

      {/* Full Filterable Lesson History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Historial de lecciones completadas
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {HISTORY_FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setHistoryFilter(f.id)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  historyFilter === f.id
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/70 dark:text-indigo-300"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Aún no hay lecciones registradas en esta categoría. ¡Completa una
            actividad para ver tu progreso aquí!
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredActivities.slice(0, 10).map((act) => (
              <div
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {MODULE_BADGE_ES[act.module]} · {act.level}
                  </span>
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                    {act.title}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {typeof act.score === "number" && (
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                      {act.score}%
                    </span>
                  )}
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    +{act.xpEarned} XP
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
