"use client";

import { useApp } from "@/lib/app-store";

export function DemoBanner() {
  const { ready, mode } = useApp();
  if (!ready || mode !== "local") return null;
  return (
    <div className="bg-amber-500 text-ink text-center text-xs sm:text-sm font-semibold px-4 py-2">
      Modo local — dados no seu navegador. Rode a migration no Supabase quando for conectar o banco
      real (sem apagar <code className="font-mono">lista_espera</code>).
    </div>
  );
}
