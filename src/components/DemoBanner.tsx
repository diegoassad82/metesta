"use client";

import { useApp } from "@/lib/app-store";
import { LOCAL_MODE_NOTICE } from "@/lib/constants";

export function DemoBanner() {
  const { ready, mode } = useApp();
  if (!ready || mode !== "local") return null;
  return (
    <div className="bg-amber-500 text-ink text-center text-xs sm:text-sm font-semibold px-4 py-2">
      {LOCAL_MODE_NOTICE}
    </div>
  );
}
