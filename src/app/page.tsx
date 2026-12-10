"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { FieldHint } from "@/components/FieldHint";
import { LaunchCountdown } from "@/components/LaunchCountdown";
import { TermsNotice } from "@/components/TermsNotice";
import { CoinIcon, TestacoinsBadge } from "@/components/TestacoinsBadge";
import { useApp } from "@/lib/app-store";
import { FIELD_HINTS } from "@/lib/focus-areas";
import { FOUNDER_SLOTS, foundersLeft, REFERRAL_NEEDED, REFERRAL_REWARD } from "@/lib/launch";
import { TESTACOINS_PER_HOUR } from "@/lib/pricing";

/** Origem (UTM/indicação) e e-mail de boas-vindas; falha silenciosa no modo demo. */
async function registerOrigin(
  nome: string,
  contato: string,
  necessidades: { sei_fazer: string; preciso_de: string }
): Promise<string | null> {
  try {
    const params = new URLSearchParams(window.location.search);
    const body: Record<string, string> = { nome, contato, ...necessidades };
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "ref"]) {
      const v = params.get(k);
      if (v) body[k] = v;
    }
    const res = await fetch("/api/lista-vip/origem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => null)) as { codigo?: string } | null;
    return json?.codigo ?? null;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const { joinWaitlist } = useApp();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [inviteLink, setInviteLink] = useState("");
  const [vagas, setVagas] = useState(FOUNDER_SLOTS);

  useEffect(() => {
    let alive = true;
    fetch("/api/fundadores")
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { slots: number; taken: number } | null) => {
        if (alive && s) setVagas(foundersLeft(s));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setLoading(true);
    setFeedback(null);
    const fd = new FormData(form);
    const nome = String(fd.get("nome") || "").trim();
    const contato = String(fd.get("contato") || "").trim();
    const seiFazer = String(fd.get("area_ou_talento") || "").trim();
    const precisoDe = String(fd.get("preciso_de") || "").trim();
    setInviteLink("");
    const res = await joinWaitlist({
      nome,
      contato,
      tipo_interesse: String(fd.get("tipo_interesse") || ""),
      area_ou_talento: seiFazer,
      cidade_estado: String(fd.get("cidade_estado") || "").trim(),
    });
    setLoading(false);
    if (res.ok) {
      setFeedback({
        ok: true,
        message: "Pronto, você está na Lista VIP! Vamos te avisar primeiro no lançamento, e já estamos de olho em quem pode te ajudar.",
      });
      form.reset();
      const codigo = await registerOrigin(nome, contato, { sei_fazer: seiFazer, preciso_de: precisoDe });
      if (codigo) setInviteLink(`${window.location.origin}/?ref=${codigo}&utm_source=indicacao`);
    } else {
      setFeedback({
        ok: false,
        message: res.error || "Não foi possível enviar agora. Tente de novo.",
      });
    }
  }

  return (
    <div>
      <section className="bg-[#06281E] text-white">
        <div className="page-shell grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0 animate-rise">
            <div className="mb-6 flex items-center gap-3">
              <span className="rounded-2xl bg-emerald-50 p-1.5">
                <BrandMark size={40} withWordmark={false} />
              </span>
              <p className="text-sm font-semibold text-emerald-200">
                O palco de quem <span className="text-amber-400">sabe fazer.</span>
              </p>
            </div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-amber-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" aria-hidden />
              Lançamento 01.01.2027 · Lista VIP aberta
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-5xl lg:text-[64px]">
              Seu talento é insubstituível. <span className="text-amber-400">Venha provar.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-emerald-50/90">
              Quem sabe ajuda quem não sabe, e recebe em troca. No Me Testa você oferece o que sabe
              fazer, recebe a ajuda de que precisa e cada entrega vira uma prova verificada do seu
              talento. O palco abre em 1º de janeiro de 2027.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <LaunchCountdown />
              <a
                href="#cadastro"
                className="inline-flex min-h-[52px] items-center rounded-2xl bg-amber-400 px-6 text-base font-extrabold text-ink transition hover:bg-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              >
                Quero meu lugar no palco
              </a>
            </div>
            <p className="mt-3 text-sm text-emerald-100/80">Gratuito. Perfis verificados. Sem bots no palco.</p>
          </div>

          <div className="min-w-0 space-y-3 animate-rise" style={{ animationDelay: "120ms" }}>
            <p className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.1em] text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
              Vitrine ao vivo
            </p>
            {[
              {
                initials: "MS",
                name: "Mariana S.",
                area: "Design & Social Media",
                text: "Disponibilizo 2 artes estratégicas para impulsionar o Instagram do seu negócio.",
                amount: 30,
                chips: [
                  ["Oferta", "chip-oferta"],
                  ["Disponível agora", "chip-live"],
                ],
                avatar: "bg-emerald-100 text-emerald-800",
              },
              {
                initials: "DF",
                name: "Diego F.",
                area: "Validação de ideias",
                text: "Preciso de pessoas reais testando meu agente de follow-up. Olhos humanos, sem bots.",
                amount: 35,
                chips: [
                  ["Busca", "chip-busca"],
                  ["Teste de Ideia", "chip-dynamic"],
                ],
                avatar: "bg-blue-100 text-blue-800",
              },
            ].map((c) => (
              <article key={c.name} className="flex items-start gap-3.5 rounded-[18px] bg-white p-4 text-ink shadow-[0_16px_32px_rgba(0,0,0,0.22)]">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${c.avatar}`} aria-hidden>
                  {c.initials}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 text-sm font-extrabold">
                      {c.name} <span className="font-semibold text-slate-500">· {c.area}</span>
                    </p>
                    <TestacoinsBadge amount={c.amount} size="sm" label="Acordo" />
                  </div>
                  <p className="text-sm leading-snug text-slate-700">{c.text}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {c.chips.map(([label, cls]) => (
                      <span key={label} className={`chip ${cls}`}>
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
            <article className="flex items-start gap-3.5 rounded-[18px] bg-amber-400 p-4 text-ink shadow-[0_16px_32px_rgba(0,0,0,0.22)]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-extrabold text-amber-400" aria-hidden>
                RM
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-sm font-extrabold">
                    Roberto M. <span className="font-semibold text-amber-900">· Analista Financeiro</span>
                  </p>
                  <span className="chip bg-ink text-amber-400">Proposta recebida</span>
                </div>
                <p className="text-sm leading-snug text-amber-950">
                  Começou revisando planilhas, ganhou 3 avaliações 5 estrelas e recebeu proposta de
                  parceria.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="comunidade-title" className="border-b border-ink/5 bg-white py-12 sm:py-16">
        <div className="page-shell">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-emerald-700">A comunidade</p>
          <h2 id="comunidade-title" className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            A comunidade brasileira que prova que talento humano é insubstituível.
          </h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COMMUNITY_PHRASES.map(([phrase, tone]) => (
              <li key={phrase} className={`rounded-[18px] p-5 text-lg font-extrabold leading-snug tracking-tight ${tone}`}>
                {phrase}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm font-semibold text-slate-500">31/12 a gente brinda. 01/01 a gente prova.</p>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="page-shell">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-emerald-700">Os dois pilares</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Um palco para quem executa. Um laboratório para quem cria.
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <article className="rounded-3xl bg-emerald-600 p-8 text-white sm:p-9">
              <span className="chip bg-white/20 text-white">Pilar 1</span>
              <h3 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">Talentos &amp; Serviços em Ação</h3>
              <p className="mt-3 leading-relaxed text-emerald-50">
                Para quem está em recolocação ou transição mostrar na prática o que sabe fazer, sem
                depender da triagem fria de currículos.
              </p>
            </article>
            <article className="rounded-3xl bg-blue-900 p-8 text-white sm:p-9">
              <span className="chip bg-white/20 text-white">Pilar 2</span>
              <h3 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">Laboratório de Ideias &amp; Apps</h3>
              <p className="mt-3 leading-relaxed text-blue-100">
                Valide ideias, MVPs, sites e agentes de IA com pessoas reais, mesmo sem verba de
                marketing.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="testacoins" className="border-y border-amber-200 bg-amber-50 py-16 sm:py-24">
        <div className="page-shell grid items-center gap-10 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <CoinIcon size={44} />
              <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-amber-700">TestaCoins</p>
            </div>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Ninguém aqui trabalha de graça.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-stone-600">
              Cada hora que você dedica a alguém volta para você como serviço de outra pessoa. Você
              ajuda com o que sabe, ganha TestaCoins e usa para receber a ajuda de que precisa. Na sua
              carteira, você vê quanto tudo isso valeria em reais.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-stone-500">
              Crédito interno da comunidade, sem conversão em dinheiro. Em breve, também vale na loja
              de benefícios de parceiros. Saldo máximo de 200 TC: o que passar vai para o Fundo
              Comunitário.
            </p>
          </div>
          <div className="grid min-w-0 gap-3.5 sm:grid-cols-2">
            {[
              ["+20 TC", "de boas-vindas quando seu perfil é verificado"],
              [`1h ≈ ${TESTACOINS_PER_HOUR} TC`, "o valor de cada troca é combinado e registrado antes"],
              ["Só na entrega", "os TestaCoins ficam reservados até as duas partes confirmarem"],
              ["+10 TC", "de bônus na sua primeira troca concluída"],
            ].map(([big, small]) => (
              <div key={big} className="rounded-[20px] border border-amber-200 bg-white p-5">
                <p className="text-[28px] font-extrabold tracking-tight text-amber-700">{big}</p>
                <p className="mt-1 text-sm leading-relaxed text-amber-950">{small}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="jornada-title" className="py-16 sm:py-24">
        <div className="page-shell">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-emerald-700">Sua jornada</p>
          <h2 id="jornada-title" className="mt-2 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Todo mundo começa de algum lugar. Aqui, você começa trocando.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">
            Não precisa ter portfólio, indicação ou experiência no currículo. Precisa saber fazer
            alguma coisa e querer mostrar. O resto a comunidade constrói com você.
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {JOURNEY.map(([title, body], i) => (
              <li key={title} className="rounded-[20px] border border-emerald-100 bg-emerald-50 p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-lg font-extrabold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-lg font-extrabold text-emerald-950">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-900">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="page-shell">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-violet-700">Dinâmicas no palco</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Mais jeitos de mostrar talento</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DYNAMICS.map((d) => (
              <article key={d.title} className="rounded-[20px] border border-slate-200 bg-white p-5">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${d.tone}`}>{d.icon}</span>
                <h3 className="mt-3 text-[17px] font-extrabold">{d.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="border-y border-slate-200 bg-white py-16 sm:py-24">
        <div className="page-shell">
          <div className="text-center">
            <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-emerald-700">Como funciona</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Do primeiro teste à reputação em 4 passos
            </h2>
          </div>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {STEPS.map(([title, body], i) => (
              <li key={title}>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-extrabold ${
                      i === STEPS.length - 1 ? "bg-amber-400 text-ink" : "bg-emerald-600 text-white"
                    }`}
                  >
                    {i + 1}
                  </span>
                  {i < STEPS.length - 1 ? <span className="hidden h-0.5 flex-1 bg-emerald-200 lg:block" aria-hidden /> : null}
                </div>
                <h3 className="mt-3 text-lg font-extrabold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="page-shell">
          <div className="grid gap-8 rounded-[28px] bg-ink p-8 text-white sm:p-12 md:grid-cols-3">
            {[
              ["Perfis verificados", "CPF e documento com foto antes de qualquer troca."],
              ["Você no controle", "Escopo combinado entre as partes. Contato só aparece depois que você aceita."],
              ["Termos transparentes", "Trocas entre membros da comunidade, sem vínculo empregatício e sem cobrança obrigatória."],
            ].map(([title, body]) => (
              <div key={title}>
                <h3 className="font-extrabold text-emerald-400">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-300">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cadastro" className="bg-emerald-600 py-16 sm:py-24">
        <div className="page-shell grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div className="min-w-0 text-white">
            <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-amber-200">Lista VIP</p>
            <h2 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-[44px]">
              Garanta seu acesso antecipado.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-emerald-50">
              Entre na Lista VIP e seja um dos primeiros a usar o Me Testa e a construir reputação no
              palco.
            </p>
            <div className="mt-6 rounded-3xl bg-[#06281E] p-6">
              <p className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-amber-300">Membros Fundadores</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">
                {vagas > 0 ? (
                  <>
                    Restam <span className="text-amber-400">{vagas}</span> de {FOUNDER_SLOTS} vagas
                  </>
                ) : (
                  "Vagas de fundador esgotadas"
                )}
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-emerald-50/90">
                Os {FOUNDER_SLOTS} primeiros membros verificados a partir de 01/01 ganham o selo numerado e
                permanente de Membro Fundador. Quem está na Lista VIP recebe o convite antes de todo mundo.
              </p>
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-emerald-50">
              Traga {REFERRAL_NEEDED} amigos que se verifiquem e ganhe {REFERRAL_REWARD} TestaCoins e o selo de
              Embaixador.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5 rounded-3xl bg-white p-6 shadow-[0_24px_48px_rgba(6,40,30,0.35)] sm:p-8">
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
                O que você sabe fazer?
              </label>
              <textarea
                id="area_ou_talento"
                name="area_ou_talento"
                rows={3}
                className="field"
                aria-describedby="waitlist-area-hint"
                placeholder={FIELD_HINTS.waitlistArea}
              />
              <FieldHint id="waitlist-area-hint">{FIELD_HINTS.waitlistArea}</FieldHint>
            </div>
            <div>
              <label className="label" htmlFor="preciso_de">
                E do que você precisa? <span className="font-normal text-slate-500">(opcional)</span>
              </label>
              <input
                id="preciso_de"
                name="preciso_de"
                maxLength={300}
                className="field"
                placeholder="Ex: um site para meu negócio, revisar meu currículo, treinar inglês"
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
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-ink px-5 font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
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
                {feedback.ok && inviteLink ? (
                  <p className="mt-2 break-all font-normal">
                    Convide quem sabe fazer: <span className="font-semibold">{inviteLink}</span>
                  </p>
                ) : null}
              </div>
            ) : null}
          </form>
        </div>
      </section>
    </div>
  );
}

const JOURNEY = [
  [
    "Troque o que você sabe",
    "Ajude alguém com o que você já faz bem e receba, em troca, a ajuda de que você precisa. Sem tirar dinheiro do bolso.",
  ],
  [
    "Acumule provas",
    "Cada entrega confirmada vira uma Prova de Execução pública, com a avaliação de quem recebeu. Fica no seu perfil e dá para compartilhar no LinkedIn.",
  ],
  [
    "Abra novas portas",
    "Com 3 trocas bem avaliadas, seu perfil ganha o selo Pronto para orçamento. Daí podem surgir clientes, parcerias e possíveis contratações.",
  ],
] as const;

const STEPS = [
  ["Publique", "Diga o que você sabe fazer ou o projeto que quer validar, com roteiro de validação."],
  ["Combine", "Receba propostas e feche o valor em TestaCoins. Contato só depois do aceite."],
  ["Entregue", "Execute com uma pessoa real e confirme a conclusão. Gratificação financeira é sempre voluntária."],
  ["Brilhe", "Ganhe avaliações, selos e até possíveis contratações."],
] as const;

const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const DYNAMICS = [
  {
    title: "Teste de Ideia",
    body: "Pessoas verificadas testam sua ideia, app ou agente e respondem um roteiro. Quem tem afinidade é avisado na hora.",
    tone: "bg-amber-100 text-amber-700",
    icon: (
      <svg {...iconProps}>
        <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
      </svg>
    ),
  },
  {
    title: "Desafio Real",
    body: "Um problema de verdade, de qualquer tamanho, para quem quer mostrar na prática que resolve.",
    tone: "bg-violet-50 text-violet-700",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    ),
  },
  {
    title: "Selos & disponibilidade",
    body: "Verificado, indicado após troca e quem está disponível agora.",
    tone: "bg-emerald-50 text-emerald-700",
    icon: (
      <svg {...iconProps}>
        <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "Ranking de resolvedores",
    body: "Destaque por conclusões, reputação e prontidão, em qualquer frente.",
    tone: "bg-blue-50 text-blue-700",
    icon: (
      <svg {...iconProps}>
        <path d="M6 20V10M12 20V4M18 20v-7" />
      </svg>
    ),
  },
];

const COMMUNITY_PHRASES: [string, string][] = [
  ["A IA escreve. A comunidade comprova.", "bg-[#06281E] text-white"],
  ["Menos \u201csou proativo\u201d. Mais \u201colha o que eu fiz\u201d.", "bg-amber-100 text-amber-950"],
  ["Quem sabe ensina, quem precisa recebe, todo mundo cresce.", "bg-emerald-50 text-emerald-900"],
  ["Bot não sobe no palco. Gente sim.", "bg-slate-100 text-ink"],
];
