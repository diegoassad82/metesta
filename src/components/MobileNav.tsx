"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_SCREENS, isScreenActive } from "@/lib/screens";

/** Barra inferior com as 5 telas do protótipo (mobile / tablet). */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/10 bg-white/95 backdrop-blur-md lg:hidden pb-[env(safe-area-inset-bottom)]"
      aria-label="Navegação móvel das 5 telas"
    >
      <ul className="mx-auto grid max-w-6xl grid-cols-5">
        {APP_SCREENS.map((s) => {
          const active = isScreenActive(pathname, s.href);
          return (
            <li key={s.id}>
              <Link
                href={s.href}
                data-screen={s.id}
                className={`flex flex-col items-center justify-center gap-0.5 px-1 py-2.5 text-center text-[10px] font-bold leading-tight ${
                  active ? "text-emerald-700" : "text-ink/50"
                }`}
              >
                <span
                  className={`mb-0.5 h-1 w-1 rounded-full ${
                    active ? "bg-emerald-600" : "bg-transparent"
                  }`}
                  aria-hidden
                />
                {s.shortLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
