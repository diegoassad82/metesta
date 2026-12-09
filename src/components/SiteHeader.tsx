"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { useApp } from "@/lib/app-store";
import { APP_SCREENS, isScreenActive } from "@/lib/screens";

export function SiteHeader() {
  const pathname = usePathname();
  const { me, signOut } = useApp();
  const isLanding = pathname === "/";

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="min-w-0" aria-label="metesta — Vitrine">
          <BrandMark compact={false} />
        </Link>

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Navegação das 5 telas"
        >
          {APP_SCREENS.map((s) => {
            const active = isScreenActive(pathname, s.href);
            return (
              <Link
                key={s.id}
                href={s.href}
                data-screen={s.id}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-ink/70 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {s.label}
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
              <Link href="/carteira" className="hidden sm:inline-flex" aria-label="Saldo Testacoins">
                <TestacoinsBadge amount={me.testacoins_balance} size="sm" />
              </Link>
              {me.role === "admin" ? (
                <Link href="/admin" className="btn-ghost text-sm px-3 py-2">
                  Moderação
                </Link>
              ) : null}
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
