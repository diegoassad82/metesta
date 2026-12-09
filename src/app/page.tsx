"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { TermsNotice } from "@/components/TermsNotice";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { useApp } from "@/lib/app-store";
import { FEATURED_SHORTCUTS } from "@/lib/focus-areas";

export default function HomePage() {
  const { joinWaitlist } = useApp();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setLoading(true);
    setFeedback(null);
    const fd = new FormData(form);
    const res = await joinWaitlist({
      nome: String(fd.get("nome") || "").trim(),
      contato: String(fd.get("contato") || "").trim(),
      tipo_interesse: String(fd.get("tipo_interesse") || ""),
      area_ou_talento: String(fd.get("area_ou_talento") || "").trim(),
      cidade_estado: String(fd.get("cidade_estado") || "").trim(),
    });
    setLoading(false);
    if (res.ok) {
      setFeedback({ ok: true, message: "Você entrou na Lista VIP! Avisaremos no lançamento." });
      form.reset();
    } else {
      setFeedback({
        ok: false,
        message: res.error || "Não foi possível enviar agora. Tente de novo.",
      });
    }
  }

  return (
    <div>
      <section className="relative overflow-hidden stage-bg stage-grid pt-12 pb-16 sm:pt-16 sm:pb-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="animate-rise">
            <div className="mb-6 lg:hidden">
              <BrandMark size={48} />
            </div>
            <p className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink mb-2">
              metesta
            </p>
            <p className="text-emerald-700 font-semibold mb-5">
              Aqui você faz o seu talento brilhar.
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] mb-6 text-ink">
              O palco de quem <span className="text-emerald-600">sabe fazer.</span>
            </h1>
            <p className="text-base sm:text-lg text-ink/65 leading-relaxed mb-8 max-w-xl">
              Cadastre o que você oferece ou procura. Encontre pessoas reais por complementaridade,
              conecte-se em trocas voluntárias e construa reputação com avaliações verificadas —
              com espaço para gratificação voluntária e propostas reais. Sem bots no palco.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <a href="#cadastro" className="btn-primary">
                Quero entrar na Lista VIP
              </a>
              <Link href="/explorar" className="btn-secondary">
                Explorar o MVP
              </Link>
            </div>
            <div aria-label="Atalhos de área em destaque">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45 mb-2">
                Comece por aqui — IA em destaque, sem engessar
              </p>
              <div className="flex flex-wrap gap-2">
                {FEATURED_SHORTCUTS.map((s) => (
                  <Link
                    key={s.id}
                    href={`/explorar`}
                    title={s.hint}
                    className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                      s.highlight
                        ? "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400"
                        : "border-ink/10 bg-white/90 text-ink/70 hover:border-emerald-200"
                    }`}
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="relative animate-rise" style={{ animationDelay: "120ms" }}>
            <div className="absolute -inset-6 bg-emerald-100/50 blur-3xl rounded-full pointer-events-none" />
            <div className="relative space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-1">
                Vitrine ao vivo
              </p>
              <article className="bg-white/95 rounded-2xl border border-ink/10 shadow-sm p-5 animate-floaty">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-ink">Mariana S.</p>
                    <p className="text-sm text-emerald-700 font-medium">Design &amp; Social Media</p>
                  </div>
                  <span className="text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 rounded-full whitespace-nowrap">
                    ★ 5.0 (4)
                  </span>
                </div>
                <p className="text-sm text-ink/65 leading-relaxed mb-3">
                  “Disponibilizo 2 artes estratégicas para impulsionar o Instagram do seu negócio.”
                </p>
                <TestacoinsBadge amount={30} size="sm" label="Acordo" />
              </article>
              <article className="bg-white/95 rounded-2xl border border-amber-200 shadow-sm p-5 lg:translate-x-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-ink">Diego F.</p>
                    <p className="text-sm text-emerald-700 font-medium">Validação de Ideias &amp; Agentes</p>
                  </div>
                  <span className="text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 px-2 py-1 rounded-full">
                    Teste Relâmpago
                  </span>
                </div>
                <p className="text-sm text-ink/65 leading-relaxed mb-3">
                  “Preciso de pessoas reais validando a hipótese do marketplace e testando meu
                  agente de follow-up — olhos humanos, sem bots.”
                </p>
                <TestacoinsBadge amount={35} size="sm" label="Acordo" />
              </article>
              <article className="bg-white/95 rounded-2xl border border-emerald-200 shadow-md p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-ink">Roberto M.</p>
                    <p className="text-sm text-emerald-700 font-medium">Analista Financeiro</p>
                  </div>
                  <span className="text-xs font-bold bg-emerald-600 text-white px-2 py-1 rounded-full">
                    ✓ Contratado após 3 avaliações
                  </span>
                </div>
                <p className="text-sm text-ink/65 leading-relaxed">
                  “Começou revisando planilhas, conquistou avaliações 5 estrelas, recebeu
                  gratificação voluntária e proposta de parceria.”
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-ink/10">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Os dois pilares do Me Testa
            </h2>
            <p className="text-ink/60">Um palco para quem executa. Um laboratório para quem cria.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <article className="rounded-2xl border border-ink/10 bg-surface p-8">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-3">
                Pilar 1
              </p>
              <h3 className="font-display text-xl font-bold mb-3">Talentos &amp; Serviços em Ação</h3>
              <p className="text-ink/65 leading-relaxed">
                Para profissionais em recolocação ou transição mostrarem o que sabem fazer na
                prática, sem depender da triagem fria de currículos.
              </p>
            </article>
            <article className="rounded-2xl border border-ink/10 bg-surface p-8">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-700 mb-3">
                Pilar 2
              </p>
              <h3 className="font-display text-xl font-bold mb-3">Laboratório de Ideias &amp; Apps</h3>
              <p className="text-ink/65 leading-relaxed">
                Para quem quer validar ideias, MVPs, sites e também fluxos de agentes de IA com
                pessoas reais — mesmo sem verba de marketing. O palco continua aberto a qualquer
                talento ou projeto.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-surface/80 border-b border-ink/10">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Dinâmicas ativas no palco
            </h2>
            <p className="text-ink/60 text-sm">
              Relâmpago, desafios, selos e ranking — sem transformar o Me Testa em &quot;só IA&quot;.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [
                "Teste Relâmpago",
                "Notificação direcionada a quem tem afinidade na área ou tags do pedido.",
              ],
              [
                "Desafio de Solução",
                "Escopos abertos para resolvedores mostrarem entrega prática e criativa.",
              ],
              [
                "Selos & disponibilidade",
                "Indicação/contratação após troca, docs verificados e quem está disponível agora.",
              ],
              [
                "Ranking de resolvedores",
                "Destaque por conclusões, reputação e prontidão — em qualquer frente.",
              ],
            ].map(([title, body]) => (
              <article key={title} className="rounded-2xl border border-ink/10 bg-white p-5">
                <h3 className="font-bold text-ink mb-2">{title}</h3>
                <p className="text-sm text-ink/65 leading-relaxed">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="py-16 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Jornada real — do teste à contratação
            </h2>
            <p className="text-ink/60">Quatro etapas. Sem burocracia. Com reputação de verdade.</p>
          </div>
          <ol className="grid md:grid-cols-4 gap-6">
            {[
              ["A Iniciativa", "Você publica o que sabe fazer ou o projeto que deseja validar."],
              [
                "Acordo Sem Compromisso",
                "Quem oferece registra horas, convertidas em Testacoins. Quem busca compara propostas e consolida o total no OK da conclusão. Contato só após aceite.",
              ],
              [
                "Avaliações e Gratificações",
                "Na conclusão, liquidam-se os Testacoins registrados. Avaliação no perfil e gratificação financeira voluntária, se fizer sentido.",
              ],
              [
                "Convite / Contratação",
                "Com fit, nasce proposta comercial ou de emprego — nunca obrigação nem vínculo automático.",
              ],
            ].map(([title, body], i) => (
              <li key={title} className="bg-white rounded-2xl border border-ink/10 p-6">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center mb-4">
                  {i + 1}
                </div>
                <h3 className="font-bold text-lg mb-2">{title}</h3>
                <p className="text-sm text-ink/65 leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-ink text-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-3xl font-extrabold tracking-tight mb-10">
            Blindagem e confiança jurídica
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-bold text-emerald-400 text-lg mb-2">Perfis Verificados</h3>
              <p className="text-white/70 text-sm leading-relaxed">
                Validação de documentos para combater perfis falsos.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-emerald-400 text-lg mb-2">Você no Controle</h3>
              <p className="text-white/70 text-sm leading-relaxed">
                Escopo da demonstração definido em comum acordo.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-emerald-400 text-lg mb-2">Termos Transparentes</h3>
              <p className="text-white/70 text-sm leading-relaxed">
                Voluntário, sem vínculo empregatício e sem cobrança obrigatória.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="cadastro" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-t border-ink/10">
        <div className="max-w-xl mx-auto bg-surface p-8 sm:p-10 rounded-3xl shadow-xl border border-ink/10">
          <div className="text-center mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Garanta seu acesso antecipado
            </h2>
            <p className="text-ink/60 text-sm">
              Entre na Lista VIP (tabela <code className="text-xs">lista_espera</code>) e seja um
              dos primeiros a usar o Me Testa.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label className="label" htmlFor="nome">
                Seu nome completo
              </label>
              <input id="nome" name="nome" required className="field" placeholder="Ex: Ana Paula Silva" />
            </div>
            <div>
              <label className="label" htmlFor="contato">
                WhatsApp ou E-mail
              </label>
              <input
                id="contato"
                name="contato"
                required
                className="field"
                placeholder="Ex: (11) 99999-9999 ou ana@email.com"
              />
            </div>
            <fieldset>
              <legend className="label">Como você quer participar?</legend>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  ["oferecer_talento", "Quero mostrar meu talento / serviços"],
                  ["validar_projeto", "Quero validar minha ideia / app"],
                  ["consumir_talento", "Quero encontrar talentos / preciso de ajuda"],
                  ["ambos", "Quero participar de tudo"],
                ].map(([value, label], idx) => (
                  <label key={value} className="cursor-pointer">
                    <input
                      type="radio"
                      name="tipo_interesse"
                      value={value}
                      className="peer sr-only"
                      required
                      defaultChecked={idx === 0}
                    />
                    <span className="block h-full rounded-xl border-2 border-ink/10 bg-white p-3 text-sm font-medium peer-checked:border-emerald-600 peer-checked:bg-emerald-50 peer-checked:text-emerald-900 transition">
                      {label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label className="label" htmlFor="area_ou_talento">
                Qual talento você oferece (ou que ajuda / ideia procura)?
              </label>
              <textarea
                id="area_ou_talento"
                name="area_ou_talento"
                rows={3}
                className="field"
                placeholder="Ex: Sou designer… / Tenho um app e preciso de testers"
              />
            </div>
            <div>
              <label className="label" htmlFor="cidade_estado">
                Cidade / Estado
              </label>
              <input
                id="cidade_estado"
                name="cidade_estado"
                className="field"
                placeholder="Ex: São Paulo - SP"
              />
            </div>
            <TermsNotice compact />
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Enviando..." : "Garantir meu Acesso Antecipado"}
            </button>
            {feedback ? (
              <div
                className={`text-center text-sm font-semibold p-4 rounded-xl ${
                  feedback.ok
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-red-50 text-red-800"
                }`}
              >
                {feedback.message}
              </div>
            ) : null}
          </form>
        </div>
      </section>
    </div>
  );
}
