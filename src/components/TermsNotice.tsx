import Link from "next/link";

export function TermsNotice({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-ink/60 leading-relaxed">
        Declaro que esta é uma ação{" "}
        <strong className="text-ink/80">voluntária de demonstração/validação</strong>, sem vínculo
        empregatício e sem cobrança obrigatória. Li os{" "}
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
        <li>Ação voluntária de demonstração ou validação — você define o escopo.</li>
        <li>
          <strong>Sem vínculo empregatício</strong> e <strong>sem cobrança obrigatória</strong>.
        </li>
        <li>
          Gratificação financeira, se houver, é <strong>voluntária</strong> (nunca obrigatória).
        </li>
        <li>Perfis passam por verificação documental conforme política da plataforma.</li>
      </ul>
      <Link href="/termos" className="inline-block mt-3 font-semibold text-emerald-800 underline">
        Ler termos completos
      </Link>
    </aside>
  );
}
