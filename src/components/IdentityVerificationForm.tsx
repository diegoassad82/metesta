"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCpf, identityFileError, isValidCpf } from "@/lib/identity/br-docs";
import { formatDateTimeBR, verificationDeadline } from "@/lib/lifecycle";

type Status = { cpf_last2?: string | null; phone_last4?: string | null; submitted_at?: string | null };

export function IdentityVerificationForm({
  verificationStatus,
  rejectionReason,
  onSubmitted,
}: {
  verificationStatus: string;
  rejectionReason?: string | null;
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
    const submittedAt = status?.submitted_at ?? null;
    const deadline = verificationDeadline(submittedAt);
    const steps = [
      { label: "Documentos enviados", detail: submittedAt ? formatDateTimeBR(submittedAt) : "agora", done: true },
      { label: "Em análise pela moderação", detail: deadline ? `prazo até ${formatDateTimeBR(deadline)}` : "prazo de até 48h", done: false },
      { label: "Aprovado: rascunhos publicados e trocas liberadas", detail: "você recebe um e-mail", done: false },
    ];
    return (
      <section
        aria-label="Andamento da verificação"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 mb-4"
      >
        <ol className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.label} className="flex gap-2">
              <span aria-hidden className="font-bold">{s.done ? "✓" : i === 1 ? "●" : "○"}</span>
              <span>
                <strong>{s.label}</strong> · {s.detail}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-emerald-900/80">
          Enquanto espera, você já pode{" "}
          <Link href="/publicar?tipo=oferta" className="underline font-semibold">
            preparar sua primeira oferta
          </Link>
          : ela fica como rascunho e entra na vitrine na aprovação.
        </p>
      </section>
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
        </p>
        {verificationStatus === "rejeitado" ? (
          <p role="alert" className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            <strong>Envio anterior recusado.</strong> Motivo: {rejectionReason?.trim() || "não informado"}. Corrija e
            envie de novo: o reenvio é gratuito e sem limite.
          </p>
        ) : null}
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
