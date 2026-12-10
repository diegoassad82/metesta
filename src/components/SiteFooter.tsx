import Link from "next/link";
import { APP_SCREENS } from "@/lib/screens";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/10 bg-surface py-10 text-center text-sm text-ink/55">
      <p className="font-display text-base font-extrabold tracking-tight text-ink mb-1">metesta</p>
      <p className="mb-3">Aqui você faz o seu talento brilhar.</p>
      <p className="mb-4 max-w-xl mx-auto px-4 text-xs leading-relaxed">
        Demonstrações, serviços e validações são{" "}
        <strong className="text-ink/80">voluntárias</strong>,{" "}
        <strong className="text-ink/80">sem vínculo empregatício</strong> e{" "}
        <strong className="text-ink/80">sem cobrança obrigatória</strong>. Gratificação financeira,
        quando houver, é sempre voluntária. TestaCoins são créditos internos pelo valor acordado na
        troca.
      </p>
      <div className="flex flex-wrap justify-center gap-3 text-xs font-semibold px-4">
        {APP_SCREENS.map((s) => (
          <Link key={s.id} href={s.href} className="hover:text-emerald-700">
            {s.shortLabel}
          </Link>
        ))}
        <Link href="/comunidade" className="hover:text-emerald-700">
          Comunidade
        </Link>
        <Link href="/termos" className="hover:text-emerald-700">
          Termos
        </Link>
      </div>
      <p className="mt-4">© {new Date().getFullYear()} Me Testa. Todos os direitos reservados.</p>
    </footer>
  );
}
