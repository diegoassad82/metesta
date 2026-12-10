"use client";

import Link from "next/link";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { ValidationScriptBlock } from "@/components/ValidationScriptBlock";
import { DYNAMIC_KIND_LABELS } from "@/lib/dynamics";
import { isGrowthContribution } from "@/lib/growth";
import { showcaseTestacoins, testacoinHint } from "@/lib/pricing";
import type { Post } from "@/lib/types";

const typeLabel = { oferta: "Oferta", busca: "Busca" } as const;
const formatLabel = {
  remoto: "Remoto",
  presencial: "Presencial",
  hibrido: "Híbrido",
} as const;

export function PostCard({
  post,
  onConnect,
}: {
  post: Post;
  onConnect?: (post: Post) => void;
}) {
  const kind = post.dynamic_kind || "padrao";
  const amount = showcaseTestacoins(post);
  const place = [post.city, post.state_uf].filter(Boolean).join(" / ");

  return (
    <article className="rounded-2xl border border-ink/10 bg-white p-5 min-w-0">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-ink/55">
        <span className="uppercase tracking-wider text-emerald-700">{typeLabel[post.post_type]}</span>
        {post.category ? <span className="break-words">{post.category}</span> : null}
        <span>{formatLabel[post.format]}</span>
        {kind !== "padrao" ? (
          <span className="text-amber-800">{DYNAMIC_KIND_LABELS[kind]}</span>
        ) : null}
        {post.available_now ? <span className="text-emerald-800">Disponível agora</span> : null}
        {post.urgent_window ? (
          <span className="text-amber-800">
            Janela urgente
            {post.urgent_window_hours ? ` · ${post.urgent_window_hours}h` : ""}
          </span>
        ) : null}
        {post.reverse_auction ? <span className="text-ink/80">Leilão reverso</span> : null}
        {isGrowthContribution(post) ? (
          <span className="text-emerald-800">Crescimento profissional</span>
        ) : null}
      </header>

      <h3 className="mt-2 font-display text-lg font-bold text-ink leading-snug break-words">
        {post.title}
      </h3>
      <p className="mt-2 text-sm text-ink/70 leading-relaxed line-clamp-2 break-words">
        {post.description}
      </p>

      <ValidationScriptBlock post={post} compact />

      <div className="mt-3">
        {post.post_type === "oferta" && amount != null ? (
          <TestacoinsBadge amount={amount} size="sm" hint={testacoinHint(post)} />
        ) : (
          <TestacoinsBadge amount={null} size="sm" hint={testacoinHint(post)} />
        )}
      </div>

      {post.tags?.length ? (
        <p className="mt-3 text-[11px] text-ink/45 break-words">
          {post.tags.slice(0, 4).join(" · ")}
        </p>
      ) : null}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-ink/5">
        <p className="text-xs text-ink/55 min-w-0 break-words">
          {post.author ? (
            <Link
              href={`/perfil/${post.author.id}`}
              className="font-semibold text-ink/80 hover:text-emerald-700"
            >
              {post.author.full_name}
            </Link>
          ) : (
            "Pessoa da comunidade"
          )}
          {place ? <span> · {place}</span> : null}
          {post.author && post.author.reputation_count > 0 ? (
            <span className="text-amber-800"> ★ {post.author.reputation_avg.toFixed(1)}</span>
          ) : null}
        </p>
        {onConnect ? (
          <button
            type="button"
            className="btn-primary text-xs px-3 py-2"
            onClick={() => onConnect(post)}
          >
            Propor Troca / Conectar
          </button>
        ) : null}
      </footer>
    </article>
  );
}
