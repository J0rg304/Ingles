"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { PlacementTest } from "@/components/placement/PlacementTest";

export default function HomePage() {
  const { profile, isHydrated } = useApp();

  if (!isHydrated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Cargando tu perfil de FluentAI...
        </div>
      </div>
    );
  }

  return profile.hasCompletedPlacement ? <Dashboard /> : <PlacementTest />;
}
