"use client";

import { useEffect, useState } from "react";
import { formatBRL, launchRpc, READY_FOR_QUOTE_MIN_PROOFS, type ValueSummary } from "@/lib/launch";

/** Mostra em reais o que a troca já rendeu: serviços recebidos e entregues. */
export function ValueSummaryCard() {
  const [summary, setSummary] = useState<ValueSummary | null>(null);

  useEffect(() => {
    let alive = true;
    void launchRpc<ValueSummary>("my_value_summary").then((s) => {
      if (alive) setSummary(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  const recebido = Number(summary?.recebido_brl ?? 0);
  const entregue = Number(summary?.entregue_brl ?? 0);

  return (
    <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
      <section className="card flex flex-col gap-2 border-emerald-200 bg-emerald-50 p-6" aria-labelledby="valor-title">
        <p id="valor-title" className="text-xs font-extrabold uppercase tracking-[0.1em] text-emerald-700">
          O que suas trocas já valem
        </p>
        {recebido > 0 || entregue > 0 ? (
          <>
            <p className="text-[15px] text-emerald-950">
              Você já recebeu <b className="text-2xl font-extrabold">{formatBRL(recebido)}</b> em serviços
            </p>
            <p className="text-[15px] text-emerald-950">
              e entregou <b className="text-xl font-extrabold">{formatBRL(entregue)}</b> em trabalho que agora é prova.
            </p>
          </>
        ) : (
          <p className="text-[15px] leading-relaxed text-emerald-950">
            Quando suas trocas forem concluídas, você vê aqui quanto esses serviços custariam fora do Me Testa.
            Ninguém aqui trabalha de graça: cada hora sua volta como serviço de outra pessoa.
          </p>
        )}
        <p className="text-[13px] text-emerald-800">
          Valores de referência informados por quem publica. Com {READY_FOR_QUOTE_MIN_PROOFS} trocas bem avaliadas, seu
          perfil ganha o selo &quot;Pronto para orçamento&quot;.
        </p>
      </section>
      <section className="card flex flex-col gap-2 p-6" aria-labelledby="loja-title">
        <div className="flex items-center gap-2">
          <p id="loja-title" className="text-xs font-extrabold uppercase tracking-[0.1em] text-violet-700">
            Loja de benefícios
          </p>
          <span className="chip bg-violet-100 text-violet-800">Em breve</span>
        </div>
        <p className="text-[15px] leading-relaxed text-slate-700">
          Use seus TestaCoins também em cursos, ferramentas, coworkings e mentorias de parceiros.
        </p>
        <p className="text-[13px] text-slate-500">TestaCoins continuam sem conversão em dinheiro.</p>
      </section>
    </div>
  );
}
