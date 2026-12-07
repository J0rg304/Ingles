"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

interface LessonSkeletonProps {
  title: string;
  subtitle?: string;
}

const GENERATION_STEPS = [
  "Calibrando nivel MCER...",
  "Diseñando contenido adaptado al tema...",
  "Preparando ejercicios interactivos...",
];

export function LessonSkeleton({ title, subtitle }: LessonSkeletonProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % GENERATION_STEPS.length);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              {title}
            </p>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
          {GENERATION_STEPS[stepIdx]}
        </span>
      </div>

      <div className="animate-pulse space-y-4">
        <div className="h-6 w-2/3 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2.5">
          <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/80" />
          <div className="h-4 w-11/12 rounded bg-slate-100 dark:bg-slate-800/80" />
          <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-slate-800/80" />
        </div>
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
    </div>
  );
}
