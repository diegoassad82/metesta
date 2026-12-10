import Link from "next/link";
import { TERMS_BULLETS } from "@/lib/constants";

export function TermsNotice({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-ink/60 leading-relaxed">
        Declaro <strong className="text-ink/80">troca entre pessoas reais da comunidade</strong>, sem
        vínculo empregatício, sem cobrança obrigatória, e sem compartilhar dados sensíveis/sigilosos.{" "}
        <Link href="/termos" className="underline text-emerald-700">
          Termos
        </Link>
        .
      </p>
    );
  }

  return (
    <aside className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5 text-sm text-emerald-950 leading-relaxed">
      <p className="font-bold mb-1">Blindagem e clareza</p>
      <ul className="list-disc pl-5 space-y-1 text-emerald-900/90">
        {TERMS_BULLETS.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <Link href="/termos" className="inline-block mt-3 font-semibold text-emerald-800 underline">
        Ler termos completos
      </Link>
    </aside>
  );
}
