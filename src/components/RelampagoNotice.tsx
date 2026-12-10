"use client";

import Link from "next/link";
import type { Post } from "@/lib/types";

/** Aviso direcionado: Teste Relâmpago alinhado às tags/afinidade do usuário. */
export function RelampagoNotice({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;

  return (
    <div
      className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3"
      role="status"
      aria-label="Notificações de Teste de Ideia"
    >
      <p className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-1">
        Teste de Ideia para você
      </p>
      <p className="text-[12px] text-amber-950/80 mb-2 leading-snug">
        Notificação direcionada por afinidade de área/tags — pessoas reais, escopo
        curto.
      </p>
      <ul className="space-y-1.5">
        {posts.slice(0, 3).map((p) => (
          <li key={p.id} className="text-sm font-semibold text-ink">
            <Link href="/explorar" className="hover:text-emerald-700 underline-offset-2 hover:underline">
              {p.title}
            </Link>
            <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-amber-700">
              Teste de Ideia
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
