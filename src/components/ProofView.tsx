import Link from "next/link";
import { ShareProof } from "@/components/ShareProof";
import type { PublicProof } from "@/lib/public-proof";

export function ProofView({ proof }: { proof: PublicProof }) {
  const when = proof.completed_at ? new Date(proof.completed_at).toLocaleDateString("pt-BR") : null;
  return (
    <article className="max-w-xl mx-auto rounded-3xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 text-amber-950">
      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Prova de Execução · Me Testa</p>
      <h1 className="font-display text-2xl font-extrabold text-ink mt-2 leading-snug">{proof.title}</h1>
      <p className="text-sm text-ink/70 mt-1">{proof.category}</p>
      <p className="mt-4 text-sm text-ink">
        <Link href={`/perfil/${proof.provider.id}`} className="font-bold underline">
          {proof.provider.full_name}
        </Link>{" "}
        entregou para {proof.client_name}
        {when ? ` em ${when}` : ""}.
      </p>
      <p className="text-sm text-ink/75 mt-2">
        <strong>Escopo:</strong> {proof.scope}
      </p>
      {proof.review ? (
        <blockquote className="mt-4 rounded-2xl bg-white/80 border border-amber-100 px-4 py-3 text-sm text-ink">
          <p className="font-bold">Nota {proof.review.rating}/5</p>
          {proof.review.comment ? <p className="mt-1">“{proof.review.comment}”</p> : null}
        </blockquote>
      ) : null}
      <ul className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold">
        {proof.provider.verified ? (
          <li className="rounded-lg bg-emerald-700 px-2.5 py-1 text-white">Identidade verificada</li>
        ) : null}
        <li className="rounded-lg bg-white border border-amber-200 px-2.5 py-1">Troca concluída pelas duas partes</li>
        {proof.review?.open_to_hire ? (
          <li className="rounded-lg bg-white border border-amber-200 px-2.5 py-1">Aberto a contratação/parceria</li>
        ) : null}
        {proof.provider.reputation_count ? (
          <li className="rounded-lg bg-white border border-amber-200 px-2.5 py-1">
            ★ {proof.provider.reputation_avg.toFixed(1)} em {proof.provider.reputation_count} avaliações
          </li>
        ) : null}
      </ul>
      <ShareProof proofId={proof.id} title={proof.title} />
      <p className="mt-6 text-xs text-ink/55">
        Registro público gerado pelo Me Testa a partir de uma troca concluída e avaliada na plataforma. Não contém
        contato nem dados pessoais.
      </p>
    </article>
  );
}
