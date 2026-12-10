"use client";

import { useState } from "react";

type Doc = { id: string; kind: string; mime_type: string };
type Data = { cpf: string | null; phone: string | null; submitted_at: string | null; documents: Doc[] };

export function IdentityReview({ profileId }: { profileId: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/verificacao/${profileId}`, { cache: "no-store" });
      const json = await res.json();
      if (!json.ok) setError(json.error || "Falha ao carregar.");
      else setData(json);
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="w-full">
        <button type="button" className="btn-ghost text-xs" onClick={load} disabled={busy}>
          {busy ? "Carregando…" : "Ver documentos"}
        </button>
        {error ? <p className="text-xs text-red-700 mt-1">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2 text-sm">
      <p>
        CPF: <strong>{data.cpf ?? "não enviado"}</strong> · Celular: <strong>{data.phone ?? "não informado"}</strong>
      </p>
      <div className="flex flex-wrap gap-3">
        {data.documents.length ? (
          data.documents.map((d) => {
            const src = `/api/admin/verificacao/${profileId}/arquivo/${d.id}`;
            const label = d.kind === "selfie" ? "Selfie com documento" : "Documento";
            return d.mime_type.startsWith("image/") ? (
              <a key={d.id} href={src} target="_blank" rel="noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={label} className="h-40 rounded-xl border border-ink/10 object-contain" />
                <span className="text-xs text-ink/60">{label}</span>
              </a>
            ) : (
              <a key={d.id} href={src} target="_blank" rel="noreferrer" className="btn-ghost text-xs">
                {label} (PDF)
              </a>
            );
          })
        ) : (
          <p className="text-ink/50">Nenhum documento enviado.</p>
        )}
      </div>
    </div>
  );
}
