"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { CEFR_INFO, CEFR_ORDER } from "@/lib/storage";
import { CEFRLevel } from "@/types";

export function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    profile,
    theme,
    toggleTheme,
    soundEnabled,
    toggleSound,
    aiConfigured,
    aiModel,
    userApiKey,
    savePersonalApiKey,
    clearPersonalApiKey,
    setManualLevel,
    retakePlacementTest,
    resetAllProgress,
  } = useApp();

  const [confirmReset, setConfirmReset] = useState(false);
  const [keyInput, setKeyInput] = useState(userApiKey);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setKeyInput(userApiKey);
  }, [userApiKey, settingsOpen]);

  if (!settingsOpen) return null;

  const handleSelectLevel = (lvl: CEFRLevel) => {
    setManualLevel(lvl);
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    savePersonalApiKey(keyInput);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Ajustes de FluentAI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nivel MCER, tema visual, sonidos y clave personal de IA
              </p>
            </div>
          </div>

          <button
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar ajustes"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* AI Connection Status + Browser Key */}
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-600 dark:text-slate-400" />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Motor de IA (Gemini)
              </span>
            </div>
            {aiConfigured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Conectado ({aiModel})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Modo Demo
              </span>
            )}
          </div>

          <form onSubmit={handleSaveKey} className="mt-3 space-y-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Tu API Key de Google Gemini (opcional, guardada solo en este
              navegador):
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? "text" : "password"}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-3 pr-9 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Mostrar u ocultar clave"
                >
                  {showKey ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <button
                type="submit"
                disabled={!keyInput.trim()}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-40"
              >
                Guardar
              </button>
              {userApiKey && (
                <button
                  type="button"
                  onClick={clearPersonalApiKey}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400"
                >
                  Borrar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Preferences: Theme & Sound */}
        <div className="mb-5 grid gap-2.5 sm:grid-cols-2">
          <button
            onClick={toggleTheme}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span className="flex items-center gap-2">
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-indigo-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              Tema {theme === "dark" ? "Oscuro" : "Claro"}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              Cambiar
            </span>
          </button>

          <button
            onClick={toggleSound}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span className="flex items-center gap-2">
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
              Efectos de sonido
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                soundEnabled
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
              }`}
            >
              {soundEnabled ? "Activos" : "Silencio"}
            </span>
          </button>
        </div>

        {/* Manual CEFR Level Selector */}
        <div className="mb-5">
          <label className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
            Cambiar nivel manualmente (MCER)
          </label>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Cambia de nivel al instante para probar las lecciones adaptadas a
            cada etapa.
          </p>
          <div className="grid grid-cols-5 gap-2">
            {CEFR_ORDER.map((lvl) => {
              const active =
                profile.level === lvl && profile.hasCompletedPlacement;
              const info = CEFR_INFO[lvl];
              return (
                <button
                  key={lvl}
                  onClick={() => handleSelectLevel(lvl)}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition ${
                    active
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/70 dark:text-indigo-300"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span className="text-sm font-bold">{lvl}</span>
                  <span className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {info.nameEs.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            onClick={retakePlacementTest}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
          >
            <RefreshCw className="h-4 w-4" />
            Repetir Test de Nivel Inicial (12 preguntas)
          </button>

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-4 w-4" />
              Reiniciar todo el progreso
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-900 dark:bg-rose-950/50">
              <span className="text-xs font-medium text-rose-800 dark:text-rose-200">
                ¿Borrar XP, racha y vocabulario guardado?
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    setConfirmReset(false);
                    resetAllProgress();
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirmar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
