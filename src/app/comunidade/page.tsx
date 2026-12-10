"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/app-store";
import { statsFromState, type CommunityStats } from "@/lib/community";
import { getBrowserClient } from "@/lib/supabase/auth";

export default function ComunidadePage() {
  const { ready, mode, me, profiles, posts, connections, callRpc } = useApp();
  const [remote, setRemote] = useState<CommunityStats | null>(null);
  const [amount, setAmount] = useState(5);
  const [flash, setFlash] = useState("");

  useEffect(() => {
    if (!ready || mode !== "supabase") return;
    void getBrowserClient()
      ?.rpc("community_stats")
      .then(({ data }) => setRemote((data as CommunityStats) ?? null));
  }, [ready, mode, connections]);

  const stats = useMemo(
    () => (mode === "supabase" ? remote : statsFromState({ profiles, posts, connections })),
    [mode, remote, profiles, posts, connections]
  );

  async function donate(e: React.FormEvent) {
    e.preventDefault();
    const res = await callRpc("donate_to_fund", { p_amount: amount });
    setFlash(res.ok ? `Obrigado! ${amount} TC foram para o Fundo Comunitário.` : res.error || "Não foi possível doar.");
  }

  const tiles: [string, number | string][] = stats
    ? [
        ["TestaCoins em circulação", stats.circulating],
        ["Reservados em trocas", stats.held],
        ["Fundo Comunitário", stats.fund_balance],
        ["Trocas concluídas", stats.completed_exchanges],
        ["Membros verificados", stats.verified_members],
        ["Anúncios ativos", stats.active_posts],
      ]
    : [];

  return (
    <div className="stage-bg min-h-[70vh] px-4 sm:px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Transparência</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">TestaCoins que circulam</h1>
          <p className="text-sm text-ink/60 mt-2 leading-relaxed">
            TestaCoin bom é TestaCoin trocado. Por isso existe um teto de saldo de{" "}
            <strong>{stats?.balance_cap ?? 200} TC</strong>: o que passar do teto vai para o{" "}
            <strong>Fundo Comunitário</strong>, que patrocina o bônus de{" "}
            <strong>{stats?.first_exchange_bonus ?? 10} TC</strong> de quem conclui a primeira troca.
          </p>
        </div>

        {stats ? (
          <section className="grid grid-cols-2 sm:grid-cols-3 gap-3" aria-label="Números da comunidade">
            {tiles.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-ink/10 bg-white px-3 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">{label}</p>
                <p className="font-display text-2xl font-extrabold text-ink">{value}</p>
              </div>
            ))}
          </section>
        ) : (
          <p className="text-sm text-ink/50">Carregando…</p>
        )}

        {stats?.top_contributors.length ? (
          <section className="rounded-3xl border border-ink/10 bg-white p-5 space-y-2">
            <h2 className="font-bold text-lg">Quem mais trocou nos últimos 90 dias</h2>
            <p className="text-xs text-ink/55">Conta quem deu e quem recebeu, não quem acumulou.</p>
            <ol className="space-y-1 text-sm">
              {stats.top_contributors.map((t, i) => (
                <li key={t.id}>
                  {i + 1}.{" "}
                  <Link href={`/perfil/${t.id}`} className="font-semibold hover:text-emerald-700">
                    {t.full_name}
                  </Link>{" "}
                  · {t.exchanges} troca{t.exchanges === 1 ? "" : "s"}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {mode === "supabase" && me?.verification_status === "verificado" ? (
          <form onSubmit={donate} className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 space-y-3">
            <h2 className="font-bold text-lg">Doar ao Fundo Comunitário</h2>
            <p className="text-sm text-ink/65">Seu saldo atual: {me.testacoins_balance} TC.</p>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="number"
                min={1}
                max={Math.max(1, me.testacoins_balance)}
                value={amount}
                onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
                className="field w-28"
                aria-label="Quantidade de TestaCoins"
              />
              <button type="submit" className="btn-primary text-sm">
                Doar
              </button>
            </div>
            {flash ? <p className="text-sm font-semibold text-emerald-800">{flash}</p> : null}
          </form>
        ) : null}
      </div>
    </div>
  );
}
