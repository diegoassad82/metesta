"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BrandMark } from "@/components/BrandMark";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { useApp } from "@/lib/app-store";
import { APP_SCREENS, isScreenActive } from "@/lib/screens";

export function SiteHeader() {
  const pathname = usePathname();
  const { me, signOut } = useApp();
  const isLanding = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-surface/95 pt-[env(safe-area-inset-top)]">
      <div className="page-shell flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3">
        <Link href="/" className="min-w-0 shrink" aria-label="metesta — Vitrine">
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
                aria-current={active ? "page" : undefined}
                className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isLanding && !me ? (
            <Link
              href="#cadastro"
              className="btn-primary text-sm px-3 sm:px-4 py-2 hidden xs:inline-flex"
            >
              Lista VIP
            </Link>
          ) : null}
          {me ? (
            <>
              <Link href="/carteira" className="hidden sm:inline-flex" aria-label="Saldo TestaCoins">
                <TestacoinsBadge amount={me.testacoins_balance} size="sm" />
              </Link>
              <button type="button" onClick={signOut} className="btn-ghost text-sm px-3 py-2">
                Sair
              </button>
            </>
          ) : (
            <Link href="/entrar" className="btn-primary text-sm px-3 sm:px-4 py-2">
              Entrar
            </Link>
          )}
          <button
            type="button"
            className="touch-target rounded-lg border border-ink/10 bg-white text-sm font-bold text-ink lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-drawer"
            onClick={() => setMenuOpen((v) => !v)}
          >
            Menu
          </button>
        </div>
      </div>

      {mounted && menuOpen
        ? createPortal(
            <>
              <button
                type="button"
                className="fixed inset-0 z-[60] bg-ink/40 lg:hidden"
                aria-label="Fechar menu"
                onClick={() => setMenuOpen(false)}
              />
              <div
                id="mobile-drawer"
                className="fixed inset-x-0 top-0 z-[61] border-b border-ink/10 bg-white shadow-lg pt-[env(safe-area-inset-top)] lg:hidden"
                role="dialog"
                aria-label="Menu de navegação"
              >
                <div className="page-shell flex h-14 items-center justify-between">
                  <p className="text-sm font-bold text-ink">Navegação</p>
                  <button
                    type="button"
                    className="btn-ghost text-sm px-3 py-2"
                    onClick={() => setMenuOpen(false)}
                  >
                    Fechar
                  </button>
                </div>
                <nav className="page-shell flex flex-col gap-1 pb-4" aria-label="Menu móvel">
                  {APP_SCREENS.map((s) => {
                    const active = isScreenActive(pathname, s.href);
                    return (
                      <Link
                        key={s.id}
                        href={s.href}
                        className={`min-h-11 rounded-xl px-3 py-3 text-sm font-semibold ${
                          active ? "bg-emerald-50 text-emerald-900" : "text-ink/75"
                        }`}
                      >
                        {s.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </>,
            document.body
          )
        : null}
    </header>
  );
}
