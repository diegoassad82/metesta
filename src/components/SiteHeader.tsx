"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { useApp } from "@/lib/app-store";

const links = [
  { href: "/explorar", label: "Explorar" },
  { href: "/publicar", label: "Publicar" },
  { href: "/conexoes", label: "Minhas Conexões" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { me, signOut } = useApp();
  const isLanding = pathname === "/";

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="min-w-0">
          <BrandMark compact={false} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-ink/70 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {isLanding && !me ? (
            <Link href="#cadastro" className="btn-primary text-sm px-4 py-2">
              Lista VIP
            </Link>
          ) : null}
          {me ? (
            <>
              <Link href={`/perfil/${me.id}`} className="hidden sm:inline-flex">
                <TestacoinsBadge amount={me.testacoins_balance} size="sm" />
              </Link>
              <Link
                href={`/perfil/${me.id}`}
                className="hidden sm:inline text-sm font-semibold text-ink/70 hover:text-ink"
              >
                {me.full_name.split(" ")[0]}
              </Link>
              <Link href="/conta" className="btn-ghost text-sm px-3 py-2">
                Conta
              </Link>
              <button type="button" onClick={signOut} className="btn-ghost text-sm px-3 py-2">
                Sair
              </button>
            </>
          ) : (
            <Link href="/entrar" className="btn-primary text-sm px-4 py-2">
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
