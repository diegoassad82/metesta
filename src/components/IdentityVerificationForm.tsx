"use client";

import { useEffect, useState } from "react";
import { formatCpf, identityFileError, isValidCpf } from "@/lib/identity/br-docs";

type Status = { cpf_last2?: string | null; phone_last4?: string | null; submitted_at?: string | null };

export function IdentityVerificationForm({
  verificationStatus,
  onSubmitted,
}: {
  verificationStatus: string;
  onSubmitted?: () => void;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    fetch("/api/verificacao")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStatus(d))
      .catch(() => {});
  }, []);

  if (verificationStatus === "verificado") return null;

  if (sent || (verificationStatus === "pendente" && status?.submitted_at)) {
    return (
      <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 mb-4">
        Documentos recebidos e em análise pela moderação. Você será liberado para publicar e propor trocas assim que
        a verificação for aprovada.
      </p>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    if (!isValidCpf(String(fd.get("cpf") || ""))) return setError("CPF inválido.");
    const fileError =
      identityFileError(fd.get("documento") as File | null, "o documento com foto") ||
      identityFileError(fd.get("selfie") as File | null, "a selfie segurando o documento");
    if (fileError) return setError(fileError);
    if (fd.get("consent") !== "on") return setError("Autorize o uso dos dados para verificação.");

    setBusy(true);
    try {
      const res = await fetch("/api/verificacao", { method: "POST", body: fd });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) return setError(data.error || "Não foi possível enviar.");
      setSent(true);
      onSubmitted?.();
    } catch {
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 bg-white border border-ink/10 rounded-3xl p-6 sm:p-8 mb-6"
      aria-labelledby="verificacao-titulo"
    >
      <div>
        <h2 id="verificacao-titulo" className="font-bold text-lg">
          Verificar identidade
        </h2>
        <p className="text-sm text-ink/60">
          Necessário para publicar e propor trocas. Seus dados são criptografados e só a moderação tem acesso.
          {verificationStatus === "rejeitado" ? " Seu envio anterior foi recusado; envie novamente." : ""}
        </p>
      </div>
      <label className="label block">
        CPF
        <input
          name="cpf"
          required
          inputMode="numeric"
          placeholder="000.000.000-00"
          className="field mt-1"
          onChange={(e) => {
            e.currentTarget.value = formatCpf(e.currentTarget.value);
          }}
        />
      </label>
      <label className="label block">
        Documento com foto (RG, CNH ou passaporte)
        <input name="documento" type="file" required accept="image/jpeg,image/png,application/pdf" className="mt-1 block text-sm" />
      </label>
      <label className="label block">
        Selfie segurando o documento
        <input name="selfie" type="file" required accept="image/jpeg,image/png" capture="user" className="mt-1 block text-sm" />
      </label>
      <p className="text-xs text-ink/50">JPG, PNG ou PDF, até 5 MB cada.</p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" className="mt-1" />
        <span>
          Autorizo o Me Testa a armazenar, de forma criptografada, meu CPF, meu documento e minha foto para verificar
          minha identidade e prevenir fraudes, enquanto minha conta existir. Posso pedir a exclusão a qualquer momento.
        </span>
      </label>
      {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? "Enviando…" : "Enviar para verificação"}
      </button>
    </form>
  );
}
