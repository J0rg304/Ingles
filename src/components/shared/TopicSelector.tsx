"use client";

import React, { useState } from "react";
import { Loader2, Shuffle, Sparkles } from "lucide-react";
import { pickSurpriseTopic } from "@/lib/fallback-data";

interface TopicSelectorProps {
  currentTopic: string;
  presets: string[];
  loading?: boolean;
  placeholder?: string;
  buttonLabel?: string;
  onSelectTopic: (topic: string) => void;
}

export function TopicSelector({
  currentTopic,
  presets,
  loading = false,
  placeholder = "Escribe cualquier tema libre (ej. Inteligencia Artificial, Viaje a Tokio, Fútbol...)",
  buttonLabel = "Generar con IA",
  onSelectTopic,
}: TopicSelectorProps) {
  const [customInput, setCustomInput] = useState("");
  const [emptyHint, setEmptyHint] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const trimmed = customInput.trim();
    if (!trimmed) {
      setEmptyHint(true);
      return;
    }
    setEmptyHint(false);
    onSelectTopic(trimmed);
  };

  const handleSurprise = () => {
    if (loading) return;
    setEmptyHint(false);
    const randomTopic = pickSurpriseTopic(currentTopic);
    setCustomInput(randomTopic);
    onSelectTopic(randomTopic);
  };

  return (
    <div className="mt-4 space-y-3">
      {/* Free-topic input + Surprise Me */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500 dark:text-indigo-400" />
          <input
            type="text"
            value={customInput}
            onChange={(e) => {
              setCustomInput(e.target.value);
              if (emptyHint) setEmptyHint(false);
            }}
            placeholder={placeholder}
            disabled={loading}
            className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-10 pr-3 text-xs font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800 sm:text-sm ${
              emptyHint
                ? "border-amber-400 dark:border-amber-600"
                : "border-slate-200 dark:border-slate-700"
            }`}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {buttonLabel}
          </button>

          <button
            type="button"
            onClick={handleSurprise}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
            title="Elegir un tema sorpresa automáticamente"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Sorpréndeme
          </button>
        </div>
      </form>

      {emptyHint && (
        <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
          Escribe un tema o elige una sugerencia para generar.
        </p>
      )}

      {/* Preset Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Sugeridos:
        </span>
        {presets.map((preset) => {
          const active =
            currentTopic.toLowerCase() === preset.toLowerCase();
          return (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setEmptyHint(false);
                setCustomInput(preset);
                onSelectTopic(preset);
              }}
              disabled={loading}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                active
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/70 dark:text-indigo-300"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>
    </div>
  );
}
