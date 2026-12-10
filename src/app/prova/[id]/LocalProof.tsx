"use client";

import { ProofView } from "@/components/ProofView";
import { useApp } from "@/lib/app-store";
import { proofFromState } from "@/lib/public-proof";

export function LocalProof({ id }: { id: string }) {
  const { ready, connections, profiles, reviews } = useApp();
  if (!ready) return <p className="text-center text-ink/50">Carregando…</p>;
  const proof = proofFromState(connections.find((c) => c.id === id), profiles, reviews);
  return proof ? <ProofView proof={proof} /> : <p className="text-center text-ink/60">Prova não encontrada.</p>;
}
