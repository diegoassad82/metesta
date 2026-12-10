"use client";

import { useEffect, useState } from "react";
import { isReadyForQuote, launchRpc, type PublicBadges } from "@/lib/launch";
import type { Profile } from "@/lib/types";

/** Selos de lançamento: Fundador nº, Embaixador e Pronto para orçamento. */
export function LaunchBadges({ profile }: { profile: Profile }) {
  const [badges, setBadges] = useState<PublicBadges | null>(null);

  useEffect(() => {
    let alive = true;
    void launchRpc<PublicBadges>("public_badges", { p_profile: profile.id }).then((b) => {
      if (alive) setBadges(b);
    });
    return () => {
      alive = false;
    };
  }, [profile.id]);

  const ready = badges?.pronto_orcamento ?? isReadyForQuote(profile);
  if (!badges?.founder_number && !badges?.embaixador && !ready) return null;

  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Selos de comunidade">
      {badges?.founder_number ? (
        <span className="chip bg-ink text-amber-400">★ Membro Fundador nº {badges.founder_number}</span>
      ) : null}
      {badges?.embaixador ? <span className="chip bg-amber-100 text-amber-900">Embaixador</span> : null}
      {ready ? (
        <span
          className="chip bg-emerald-700 text-white"
          title="3 ou mais trocas avaliadas com nota média 4 ou mais. Pedidos pagos chegam em breve."
        >
          Pronto para orçamento
        </span>
      ) : null}
    </div>
  );
}
