"use client";

import { isDemoMode } from "@/lib/supabase/config";

export function DemoBanner() {
  if (!isDemoMode()) return null;
  return (
    <div className="bg-amber-500 text-ink text-center text-xs sm:text-sm font-semibold px-4 py-2">
      Modo demonstração — dados de amostra. Configure{" "}
      <code className="font-mono">NEXT_PUBLIC_SUPABASE_*</code> para conectar o projeto real.
    </div>
  );
}
