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

export function initials(name: string): string {
  return name
    .replace(/[^\p{L}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function VerifiedSeal({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Verificado" className="shrink-0">
      <path
        d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"
        fill="#059669"
      />
      <path d="M8.5 12.2l2.3 2.3 4.7-4.8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function PostCard({
  post,
  onConnect,
}: {
  post: Post;
  onConnect?: (post: Post) => void;
}) {
  const kind = post.dynamic_kind || "padrao";
  const amount = showcaseTestacoins(post);
  const place = [post.city, post.state_uf].filter(Boolean).join(", ");
  const isOffer = post.post_type === "oferta";
  const urgent = Boolean(post.urgent_window);
  const tags = post.tags ?? [];
  const author = post.author;

  return (
    <article className="card flex min-w-0 flex-col overflow-hidden">
      {urgent ? <div className="h-1 bg-amber-500" aria-hidden /> : null}
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="flex min-w-0 flex-wrap gap-1.5">
          <span className={`chip ${isOffer ? "chip-oferta" : "chip-busca"}`}>{typeLabel[post.post_type]}</span>
          <span className="chip chip-neutral">{formatLabel[post.format]}</span>
          {post.available_now ? (
            <span className="chip chip-live">
              <span className="h-[7px] w-[7px] rounded-full bg-green-600" aria-hidden />
              Disponível agora
            </span>
          ) : null}
          {urgent ? (
            <span className="chip chip-urgent">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              Janela urgente
              {post.urgent_window_hours ? ` · ${post.urgent_window_hours}h` : ""}
            </span>
          ) : null}
          {kind !== "padrao" ? <span className="chip chip-dynamic">{DYNAMIC_KIND_LABELS[kind]}</span> : null}
          {post.reverse_auction ? <span className="chip chip-dynamic">Leilão reverso</span> : null}
          {isGrowthContribution(post) ? <span className="chip chip-dynamic">Crescimento profissional</span> : null}
        </div>
        <div className="shrink-0">
          <TestacoinsBadge amount={isOffer ? amount : null} size="sm" hint={testacoinHint(post)} />
        </div>
      </div>

      <div className="flex-1 px-5 pt-3">
        {post.category ? (
          <p className={`text-xs font-semibold break-words ${isOffer ? "text-emerald-700" : "text-blue-700"}`}>
            {post.category}
          </p>
        ) : null}
        <h3 className="mt-1 text-[19px] font-extrabold leading-snug tracking-tight text-ink break-words">
          {post.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-2 break-words">
          {post.description}
        </p>

        {tags.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.slice(0, 3).map((t) => (
              <span key={t} className="tag">
                #{t.toLowerCase()}
              </span>
            ))}
            {tags.length > 3 ? (
              <span className="tag bg-transparent text-slate-500">+{tags.length - 3}</span>
            ) : null}
          </div>
        ) : null}

        <ValidationScriptBlock post={post} compact />
      </div>

      <footer className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 px-5 py-3.5">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${
            isOffer ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
          }`}
          aria-hidden
        >
          {author ? initials(author.full_name) : "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-sm font-bold text-ink">
            {author ? (
              <Link href={`/perfil/${author.id}`} className="truncate hover:text-emerald-700">
                {author.full_name}
              </Link>
            ) : (
              "Pessoa da comunidade"
            )}
            {author?.verification_status === "verificado" ? <VerifiedSeal /> : null}
          </p>
          <p className="text-xs text-slate-500 break-words">
            {place || "Brasil"}
            {author && author.reputation_count > 0 ? (
              <>
                {" · "}
                <span className="font-bold text-amber-800">★ {author.reputation_avg.toFixed(1).replace(".", ",")}</span>{" "}
                ({author.reputation_count} {author.reputation_count === 1 ? "troca" : "trocas"})
              </>
            ) : author ? (
              <> · <span className="font-semibold text-slate-700">Novo membro</span></>
            ) : null}
          </p>
        </div>
        {onConnect ? (
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink px-4 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            onClick={() => onConnect(post)}
          >
            Propor troca
          </button>
        ) : null}
      </footer>
    </article>
  );
}
