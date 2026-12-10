import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProofView } from "@/components/ProofView";
import type { PublicProof } from "@/lib/public-proof";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { LocalProof } from "./LocalProof";

type Params = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

const loadProof = cache(async (id: string): Promise<PublicProof | null> => {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured || !UUID.test(id)) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data } = await client.rpc("public_proof", { p_connection_id: id });
  return (data as PublicProof | null) ?? null;
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const proof = await loadProof((await params).id);
  if (!proof) return { title: "Prova de Execução · Me Testa" };
  const title = `${proof.provider.full_name} entregou: ${proof.title}`;
  const description = proof.review
    ? `Nota ${proof.review.rating}/5 numa troca concluída e verificada no Me Testa.`
    : "Troca concluída e verificada no Me Testa.";
  return { title, description, openGraph: { title, description, type: "article" } };
}

export default async function ProvaPage({ params }: Params) {
  const { id } = await params;
  if (!getSupabaseEnv().isConfigured) {
    return (
      <div className="stage-bg min-h-[70vh] px-4 py-10">
        <LocalProof id={id} />
      </div>
    );
  }
  const proof = await loadProof(id);
  if (!proof) notFound();
  return (
    <div className="stage-bg min-h-[70vh] px-4 py-10">
      <ProofView proof={proof} />
    </div>
  );
}
