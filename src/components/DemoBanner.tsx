"use client";

import { useApp } from "@/lib/app-store";
import { LOCAL_MODE_NOTICE } from "@/lib/constants";

export function DemoBanner() {
  const { ready, mode, syncError, clearSyncError } = useApp();
  if (ready && mode === "supabase" && syncError) {
    return (
      <div role="alert" className="bg-red-600 text-white text-center text-xs sm:text-sm font-semibold px-4 py-2">
        Não foi possível salvar: {syncError}{" "}
        <button type="button" className="underline ml-2" onClick={clearSyncError}>
          Fechar
        </button>
      </div>
    );
  }
  if (!ready || mode !== "local") return null;
  return (
    <div className="bg-amber-500 text-ink text-center text-xs sm:text-sm font-semibold px-4 py-2">
      {LOCAL_MODE_NOTICE}
    </div>
  );
}
