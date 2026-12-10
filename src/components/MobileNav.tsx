"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/lib/app-store";
import { APP_SCREENS, isScreenActive } from "@/lib/screens";

/** Barra inferior com as 5 telas (mobile / tablet) — alvos ≥44px + safe area. */
export function MobileNav() {
  const pathname = usePathname();
  const { me } = useApp();
  // Visitante não vê as telas internas: todas levam ao login.
  if (!me) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/10 bg-white/95 backdrop-blur-md lg:hidden pb-[env(safe-area-inset-bottom)]"
      aria-label="Navegação móvel das 5 telas"
    >
      <ul className="mx-auto grid max-w-6xl grid-cols-5">
        {APP_SCREENS.map((s) => {
          const active = isScreenActive(pathname, s.href);
          return (
            <li key={s.id} className="min-w-0">
              <Link
                href={s.href}
                data-screen={s.id}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-center text-[10px] font-bold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  active ? "text-emerald-700" : "text-ink/50"
                }`}
              >
                <span
                  className={`mb-0.5 h-1.5 w-1.5 rounded-full ${
                    active ? "bg-emerald-600" : "bg-transparent"
                  }`}
                  aria-hidden
                />
                <span className="truncate max-w-full px-0.5">{s.shortLabel}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
