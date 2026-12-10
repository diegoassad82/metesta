"use client";

import Link from "next/link";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { ValidationScriptBlock } from "@/components/ValidationScriptBlock";
import { DYNAMIC_KIND_LABELS } from "@/lib/dynamics";
import { isGrowthContribution } from "@/lib/growth";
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
  const growth = isGrowthContribution(post);
  const kind = post.dynamic_kind || "padrao";

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-ink/10 bg-white/90 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md min-w-0">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 via-emerald-500 to-amber-400 opacity-80" />
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3 min-w-0">
        <div className="min-w-0 break-safe">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 break-words">
            {typeLabel[post.post_type]}
            {post.category ? ` · ${post.category}` : ""}
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-ink leading-snug break-words">
            {post.title}
          </h3>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span className="rounded-full border border-ink/10 bg-surface px-2.5 py-1 text-xs font-semibold text-ink/70">
            {formatLabel[post.format]}
          </span>
          {kind === "relampago" ? (
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
              {DYNAMIC_KIND_LABELS.relampago}
            </span>
          ) : null}
          {kind === "desafio" ? (
            <span className="rounded-lg border border-ink/20 bg-ink/5 px-2 py-0.5 text-[10px] font-bold text-ink/80">
              {DYNAMIC_KIND_LABELS.desafio}
            </span>
          ) : null}
          {post.available_now ? (
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              Disponível agora
            </span>
          ) : null}
          {growth ? (
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              Crescimento profissional
            </span>
          ) : null}
          {post.testacoins_amount > 0 ? (
            <TestacoinsBadge
              amount={post.testacoins_amount}
              size="sm"
              label={post.post_type === "oferta" ? "Recompensa" : "Custo"}
            />
          ) : null}
        </div>
      </div>

      <p className="text-sm text-ink/70 leading-relaxed line-clamp-3">{post.description}</p>

      <ValidationScriptBlock post={post} compact />

      {post.tags?.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.slice(0, 6).map((t) => (
            <span
              key={t}
              className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
            >
              #{t}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/5 pt-3">
        <div className="text-xs text-ink/55">
          {post.author ? (
            <Link
              href={`/perfil/${post.author.id}`}
              className="font-semibold text-ink/80 hover:text-emerald-700"
            >
              {post.author.full_name}
            </Link>
          ) : null}
          {(post.city || post.state_uf) && (
            <span>
              {" "}
              · {[post.city, post.state_uf].filter(Boolean).join(" / ")}
            </span>
          )}
          {post.author && post.author.reputation_count > 0 && (
            <span className="ml-1 text-amber-700 font-semibold">
              ★ {post.author.reputation_avg.toFixed(1)}
            </span>
          )}
        </div>
        {onConnect ? (
          <button
            type="button"
            className="btn-primary text-xs px-3 py-2"
            onClick={() => onConnect(post)}
          >
            Propor Troca / Conectar
          </button>
        ) : null}
      </div>
    </article>
  );
}
