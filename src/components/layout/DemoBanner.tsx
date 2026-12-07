"use client";

import React from "react";
import { AlertTriangle, KeyRound, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function DemoBanner() {
  const {
    isHydrated,
    aiConfigured,
    staticMode,
    runtimeDemoNotice,
    setSettingsOpen,
  } = useApp();

  if (!isHydrated) return null;
  if (aiConfigured && !runtimeDemoNotice) return null;

  return (
    <div className="border-b border-amber-200/80 bg-amber-50/90 px-4 py-2.5 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200/70 text-amber-800 dark:bg-amber-900/80 dark:text-amber-300">
            {runtimeDemoNotice ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
          </span>
          <p className="leading-snug">
            <span className="font-semibold">Modo Demo activo:</span>{" "}
            {runtimeDemoNotice ? (
              runtimeDemoNotice
            ) : staticMode ? (
              <>
                pega tu clave de Gemini en{" "}
                <strong>Configurar API Key</strong> para activar la generación
                con IA en vivo en cualquier tema.
              </>
            ) : (
              <>
                añade{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                  AI_API_KEY
                </code>{" "}
                en{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                  .env.local
                </code>{" "}
                o pega tu clave en Ajustes para generar lecciones infinitas con
                Gemini.
              </>
            )}
          </p>
        </div>

        <button
          onClick={() => setSettingsOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 shadow-sm transition hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
        >
          <KeyRound className="h-3.5 w-3.5" />
          Configurar API Key
        </button>
      </div>
    </div>
  );
}
