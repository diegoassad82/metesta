"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TermsNotice } from "@/components/TermsNotice";
import { useApp } from "@/lib/app-store";

export default function EntrarPage() {
  const { me, signInLocal, acceptTerms, mode } = useApp();
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  if (me) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Você já está dentro</h1>
        <p className="text-ink/60 mb-6">Olá, {me.full_name}.</p>
        <Link href="/explorar" className="btn-primary">
          Ir para Explorar
        </Link>
      </div>
    );
  }

  function handleLocal() {
    if (!accepted) {
      setError("Aceite os termos para continuar.");
      return;
    }
    signInLocal();
    acceptTerms();
    router.push("/explorar");
  }

  return (
    <div className="stage-bg min-h-[70vh] px-4 py-14">
      <div className="max-w-md mx-auto bg-white border border-ink/10 rounded-3xl p-8 shadow-lg animate-rise">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Acesso</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">
          Entrar no Me Testa
        </h1>
        <p className="text-sm text-ink/60 mb-6 leading-relaxed">
          {mode === "local"
            ? "Backend local ativo (localStorage) enquanto as migrations do Supabase não forem aplicadas. Entre como pessoa real neste dispositivo para usar o MVP."
            : "Supabase detectado. Auth por e-mail virá em seguida; por ora o acesso local continua disponível."}
        </p>

        <TermsNotice />

        <label className="flex items-start gap-2 text-sm mt-5 mb-4">
          <input
            type="checkbox"
            className="mt-1"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
          />
          <span>
            Li e aceito: troca voluntária entre pessoas, sem vínculo empregatício, sem cobrança
            obrigatória e sem compartilhar dados sensíveis.
          </span>
        </label>

        {error ? <p className="text-sm font-semibold text-red-700 mb-3">{error}</p> : null}

        <button type="button" onClick={handleLocal} className="btn-primary w-full mb-3">
          Continuar neste dispositivo
        </button>

        <p className="text-xs text-ink/50 text-center">
          Schema em <code>supabase/migrations/001_init_metesta_mvp.sql</code> — execute manualmente
          no Supabase quando for conectar o banco real.
        </p>
      </div>
    </div>
  );
}
