"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TermsNotice } from "@/components/TermsNotice";
import { useDemo } from "@/lib/demo-store";
import { isDemoMode } from "@/lib/supabase/config";

export default function EntrarPage() {
  const { me, signInDemo, acceptTerms } = useDemo();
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

  function handleDemo() {
    if (!accepted) {
      setError("Aceite os termos para continuar.");
      return;
    }
    signInDemo();
    acceptTerms();
    router.push("/explorar");
  }

  return (
    <div className="stage-bg min-h-[70vh] px-4 py-14">
      <div className="max-w-md mx-auto bg-white border border-ink/10 rounded-3xl p-8 shadow-lg animate-rise">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Acesso</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">Entrar no Me Testa</h1>
        <p className="text-sm text-ink/60 mb-6 leading-relaxed">
          {isDemoMode()
            ? "Supabase Auth ainda não configurado neste ambiente. Use o login demonstração para percorrer o MVP."
            : "Use e-mail/senha via Supabase Auth. Enquanto as credenciais de Auth não estiverem ativas no app, o modo demo permanece disponível."}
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
            Li e aceito os termos: demonstração voluntária, sem vínculo empregatício e sem cobrança
            obrigatória.
          </span>
        </label>

        {error ? <p className="text-sm font-semibold text-red-700 mb-3">{error}</p> : null}

        <button type="button" onClick={handleDemo} className="btn-primary w-full mb-3">
          Entrar em modo demonstração
        </button>

        <p className="text-xs text-ink/50 text-center">
          Cadastro real com e-mail: configure Auth no Supabase e as envs{" "}
          <code>NEXT_PUBLIC_SUPABASE_*</code>. Schema em{" "}
          <code>supabase/migrations/001_mvp_schema.sql</code>.
        </p>
      </div>
    </div>
  );
}
