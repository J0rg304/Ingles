"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface AIErrorCardProps {
  message: string;
  retryAfterSec?: number;
  onRetry: () => void;
}

export function AIErrorCard({
  message,
  retryAfterSec,
  onRetry,
}: AIErrorCardProps) {
  const [countdown, setCountdown] = useState(retryAfterSec || 0);

  useEffect(() => {
    setCountdown(retryAfterSec || 0);
  }, [retryAfterSec, message]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-amber-200 bg-amber-50/90 p-6 text-amber-950 shadow-soft dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200/70 text-amber-800 dark:bg-amber-900/70 dark:text-amber-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold">
            No se pudo generar contenido nuevo en este intento
          </p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{message}</p>
        </div>
      </div>

      <button
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
      >
        <RefreshCw className="h-4 w-4" />
        {countdown > 0 ? `Reintentar (${countdown}s)` : "Reintentar con IA"}
      </button>
    </div>
  );
}
