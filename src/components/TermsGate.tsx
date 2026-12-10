"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { TermsNotice } from "@/components/TermsNotice";
import { useApp } from "@/lib/app-store";

const FREE_PATHS = ["/entrar", "/termos", "/auth"];

/** Aceite único dos termos: aparece uma vez para quem entrou e ainda não aceitou. */
export function TermsGate() {
  const { me, ready, acceptTerms } = useApp();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);

  if (!ready || !me || me.terms_accepted_at) return null;
  if (FREE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return (
    <>
      <div className="sheet-backdrop" aria-hidden />
      <div className="sheet-modal space-y-4" role="dialog" aria-modal="true" aria-labelledby="terms-gate-title">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-emerald-700">Antes de começar</p>
          <h2 id="terms-gate-title" className="mt-1 text-xl font-extrabold tracking-tight">
            Combinados do Me Testa
          </h2>
          <p className="mt-1 text-sm text-slate-600">Você só precisa aceitar uma vez. Guardamos o registro com segurança.</p>
        </div>
        <TermsNotice />
        <label className="flex items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            name="terms"
            className="mt-1 h-4 w-4 accent-emerald-600"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <span>
            Li e aceito: troca entre membros da comunidade, sem vínculo empregatício, sem cobrança obrigatória e sem
            compartilhar dados sensíveis ou sigilosos.
          </span>
        </label>
        <button
          type="button"
          disabled={!checked}
          onClick={acceptTerms}
          className="inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-emerald-600 font-extrabold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Aceitar e continuar
        </button>
      </div>
    </>
  );
}
