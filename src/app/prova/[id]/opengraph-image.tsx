import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import type { PublicProof } from "@/lib/public-proof";
import { getSupabaseEnv } from "@/lib/supabase/config";

export const alt = "Prova de Execução · Me Testa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const UUID = /^[0-9a-f-]{36}$/i;

async function loadProof(id: string): Promise<PublicProof | null> {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured || !UUID.test(id)) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data } = await client.rpc("public_proof", { p_connection_id: id });
  return (data as PublicProof | null) ?? null;
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const proof = await loadProof((await params).id);
  const name = proof?.provider.full_name ?? "Membro do Me Testa";
  const title = proof?.title ?? "Troca concluída e verificada";
  const rating = proof?.review ? `Nota ${proof.review.rating}/5` : "Troca concluída pelas duas partes";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#06281E",
          color: "white",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: "#FBBF24", letterSpacing: 2 }}>
          PROVA DE EXECUÇÃO · ME TESTA
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 40, color: "#A7F3D0" }}>{name} entregou</div>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
            {title.length > 70 ? `${title.slice(0, 67)}…` : title}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30 }}>
          <div style={{ display: "flex", background: "#FBBF24", color: "#06281E", padding: "10px 22px", borderRadius: 16, fontWeight: 800 }}>
            {rating}
          </div>
          <div style={{ display: "flex", color: "#D1FAE5" }}>
            {proof?.provider.verified ? "Identidade verificada · " : ""}metesta.com.br
          </div>
        </div>
      </div>
    ),
    size
  );
}
