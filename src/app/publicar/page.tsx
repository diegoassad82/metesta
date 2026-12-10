"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FieldHint } from "@/components/FieldHint";
import { TagPicker } from "@/components/TagPicker";
import { CoinIcon } from "@/components/TestacoinsBadge";
import { TestacoinsHint } from "@/components/TestacoinsNotice";
import { useApp } from "@/lib/app-store";
import { fetchAreaExtraction } from "@/lib/ai/client";
import { DYNAMIC_KIND_LABELS, type DynamicKind } from "@/lib/dynamics";
import { FIELD_HINTS } from "@/lib/focus-areas";
import { parseBRL } from "@/lib/launch";
import {
  PROFESSIONAL_GROWTH_CONTRIBUTIONS,
  RECIPROCITY_NOTICE,
} from "@/lib/reciprocity";
import { formatTestacoins, hoursToTestacoins } from "@/lib/pricing";
import { learnTagsFromText, normalizeTagList, upsertTagUsage } from "@/lib/tags/catalog";
import { validatePostForm } from "@/lib/validations";
import type { FormatType, PostType } from "@/lib/types";

export default function PublicarPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-16 text-center text-ink/50">
          Carregando…
        </div>
      }
    >
      <PublicarForm />
    </Suspense>
  );
}

function PublicarForm() {
  const { me, createPost } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [postType, setPostType] = useState<PostType>("oferta");
  const [format, setFormat] = useState<FormatType>("remoto");
  const [tags, setTags] = useState<string[]>([]);
  const [hours, setHours] = useState(5);
  const [urgentWindow, setUrgentWindow] = useState(false);
  const [urgentHours, setUrgentHours] = useState(48);
  const [reverseAuction, setReverseAuction] = useState(true);
  const [whatToTest, setWhatToTest] = useState("");
  const [whereFails, setWhereFails] = useState("");
  const [expectedReturn, setExpectedReturn] = useState("");
  const [growthContribution, setGrowthContribution] = useState(false);
  const [dynamicKind, setDynamicKind] = useState<DynamicKind>("padrao");
  const [availableNow, setAvailableNow] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const tipo = searchParams.get("tipo");
    if (tipo === "oferta" || tipo === "busca") setPostType(tipo);
    const titulo = searchParams.get("titulo");
    if (titulo && !title) setTitle(titulo.slice(0, 140));
    const tag = searchParams.get("tag");
    if (tag && !tags.includes(tag)) setTags((prev) => [...prev, tag].slice(0, 8));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed from URL once on mount params
  }, [searchParams]);

  if (!me) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Publique no Me Testa</h1>
        <p className="text-ink/60 mb-6">Entre para cadastrar uma oferta ou busca entre pessoas reais.</p>
        <Link href="/entrar" className="btn-primary">
          Entrar
        </Link>
      </div>
    );
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!me) return;
    const fd = new FormData(e.currentTarget);
    const nextTitle = String(fd.get("title") || title || "").trim();
    const description = String(fd.get("description") || "").trim();
    const amount = postType === "oferta" ? hoursToTestacoins(hours) : 0;
    const check = validatePostForm({
      title: nextTitle,
      description,
      post_type: postType,
      format,
      termsAccepted: Boolean(me.terms_accepted_at),
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    const category = String(fd.get("category") || "").trim();
    const normalizedTags = normalizeTagList(tags);
    for (const t of normalizedTags) upsertTagUsage(t, 1);
    learnTagsFromText([nextTitle, description, category].join(" "));

    const published = createPost({
      title: nextTitle,
      post_type: postType,
      category,
      tags: normalizedTags,
      description,
      format,
      availability: String(fd.get("availability") || "").trim(),
      city: String(fd.get("city") || me.city || "").trim(),
      state_uf: String(fd.get("state_uf") || me.state_uf || "")
        .trim()
        .toUpperCase()
        .slice(0, 2),
      testacoins_amount: amount,
      estimated_hours: postType === "oferta" ? hours : null,
      urgent_window: urgentWindow,
      urgent_window_hours: urgentWindow ? urgentHours : null,
      reverse_auction: postType === "busca" ? reverseAuction : false,
      validation_what_to_test: whatToTest.trim() || null,
      validation_where_fails: whereFails.trim() || null,
      validation_expected_return: expectedReturn.trim() || null,
      is_growth_contribution: postType === "oferta" ? growthContribution : false,
      dynamic_kind: dynamicKind,
      available_now: availableNow,
      valor_referencia_brl: parseBRL(String(fd.get("valor_referencia_brl") || "")),
    });
    if (!published.ok) {
      setError(published.error || "Não foi possível publicar.");
      return;
    }
    router.push(published.draft ? "/conta?rascunho=1#meus-anuncios" : "/explorar");
  }

  const termsDone = Boolean(me.terms_accepted_at);
  const pill = (on: boolean) =>
    `inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition ${
      on ? "border-ink bg-ink text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
    }`;
  const toggleChip = (on: boolean, onCls: string) =>
    `inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition ${
      on ? onCls : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
    }`;
  const stepTitle = (n: number, text: string) => (
    <div className="flex items-center gap-2.5">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-[13px] font-extrabold text-white">
        {n}
      </span>
      <h2 className="text-[17px] font-extrabold">{text}</h2>
    </div>
  );

  return (
    <div className="py-8 sm:py-10">
      <div className="page-shell max-w-3xl mx-auto min-w-0">
        <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-emerald-700">+ Publicar</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight">Cadastrar oportunidade</h1>
        <p className="mt-1.5 text-[15px] text-slate-600">Leva uns 2 minutos. Você pode editar depois.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          <fieldset>
            <legend className="sr-only">Tipo</legend>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1.5">
              {(
                [
                  ["oferta", "O que eu ofereço / sei fazer", "Você ganha TestaCoins"],
                  ["busca", "O que eu procuro / quero validar", "Você usa TestaCoins"],
                ] as const
              ).map(([value, label, sub]) => (
                <label key={value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="post_type"
                    className="peer sr-only"
                    checked={postType === value}
                    onChange={() => setPostType(value)}
                  />
                  <span className="block h-full rounded-xl px-4 py-3 text-slate-600 transition peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-emerald-700">
                    <span className={`block text-sm font-extrabold sm:text-[15px] ${postType === value ? (value === "oferta" ? "text-emerald-800" : "text-blue-800") : ""}`}>
                      {label}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">{sub}</span>
                  </span>
                </label>
              ))}
            </div>
            {postType === "oferta" ? (
              <details className="mt-2 text-sm text-slate-600">
                <summary className="cursor-pointer">
                  Sua oferta é uma contribuição ao crescimento da comunidade.{" "}
                  <span className="font-semibold text-emerald-700">Ver ideias</span>
                </summary>
                <p className="mt-2 text-[13px]">{RECIPROCITY_NOTICE}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PROFESSIONAL_GROWTH_CONTRIBUTIONS.map((item) => (
                    <span key={item} className="chip chip-neutral">
                      {item}
                    </span>
                  ))}
                </div>
              </details>
            ) : null}
          </fieldset>

          <section className="card space-y-4 p-5 sm:p-6">
            {stepTitle(1, postType === "oferta" ? "O que você oferece" : "O que você procura")}
            <div>
              <label className="label" htmlFor="title">
                Título
              </label>
              <input
                id="title"
                name="title"
                required
                minLength={3}
                className="field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-describedby="hint-title"
                placeholder={postType === "oferta" ? "Ex.: Reviso sua planilha de fluxo de caixa" : "Ex.: Busco 5 pessoas para testar meu app"}
              />
              <FieldHint id="hint-title">{FIELD_HINTS.title}</FieldHint>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="category">
                  Área / categoria
                </label>
                <input
                  id="category"
                  name="category"
                  className="field"
                  placeholder="Ex.: Design, Planilhas"
                />
              </div>
              <TagPicker
                tags={tags}
                onChange={setTags}
                corpus={[title, whatToTest, whereFails, expectedReturn].filter(Boolean)}
              />
            </div>
            <div>
              <label className="label" htmlFor="description">
                Descrição objetiva do escopo
              </label>
              <textarea
                id="description"
                name="description"
                required
                rows={4}
                className="field"
                aria-describedby="hint-description"
                placeholder="O que está incluído e como será a entrega"
              />
              <FieldHint id="hint-description">{FIELD_HINTS.description}</FieldHint>
              <button
                type="button"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                onClick={async () => {
                  const descriptionEl = document.getElementById("description") as HTMLTextAreaElement | null;
                  const text = [title, descriptionEl?.value || ""].join(" ");
                  const extracted = await fetchAreaExtraction(text);
                  if (extracted.tags.length) {
                    setTags((prev) => normalizeTagList([...prev, ...extracted.tags]));
                  }
                  const cat = document.getElementById("category") as HTMLInputElement | null;
                  if (cat && !cat.value && extracted.categories[0]) {
                    cat.value = extracted.categories[0];
                  }
                }}
              >
                ✦ Sugerir tags e área automaticamente
              </button>
            </div>

            <fieldset className="space-y-3 rounded-2xl bg-slate-50 p-4">
              <legend className="float-left w-full text-sm font-extrabold">
                Roteiro de Validação em 3 Pontos{" "}
                <span className="font-medium text-slate-500">
                  {postType === "busca" ? "(recomendado)" : "(opcional)"}
                </span>
              </legend>
              <p className="text-[13px] text-slate-500">Ajuda quem vai executar a entender o cenário.</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor="validation_what">
                    O que testar
                  </label>
                  <input
                    id="validation_what"
                    className="field"
                    value={whatToTest}
                    onChange={(e) => setWhatToTest(e.target.value)}
                    placeholder="Ex.: onboarding"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="validation_fails">
                    Onde costuma falhar
                  </label>
                  <input
                    id="validation_fails"
                    className="field"
                    value={whereFails}
                    onChange={(e) => setWhereFails(e.target.value)}
                    placeholder="Ex.: confirmação de e-mail"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="validation_return">
                    Retorno esperado
                  </label>
                  <input
                    id="validation_return"
                    className="field"
                    value={expectedReturn}
                    onChange={(e) => setExpectedReturn(e.target.value)}
                    placeholder="Ex.: 3 fricções + prints"
                  />
                </div>
              </div>
            </fieldset>
          </section>

          <section className="card space-y-4 p-5 sm:p-6">
            {stepTitle(2, "Como e quando")}
            <fieldset>
              <legend className="label">Formato</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["remoto", "Remoto"],
                    ["presencial", "Presencial"],
                    ["hibrido", "Híbrido"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className={pill(format === value)}>
                    <input
                      type="radio"
                      name="format"
                      className="sr-only"
                      checked={format === value}
                      onChange={() => setFormat(value)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-[1fr_90px_1.4fr]">
              <div>
                <label className="label" htmlFor="city">
                  Cidade
                </label>
                <input id="city" name="city" className="field" defaultValue={me.city || ""} />
              </div>
              <div>
                <label className="label" htmlFor="state_uf">
                  UF
                </label>
                <input
                  id="state_uf"
                  name="state_uf"
                  className="field"
                  maxLength={2}
                  defaultValue={me.state_uf || ""}
                />
              </div>
              <div>
                <label className="label" htmlFor="availability">
                  Disponibilidade / prazo
                </label>
                <input
                  id="availability"
                  name="availability"
                  className="field"
                  placeholder="Ex.: 2 sessões por semana"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className={toggleChip(availableNow, "border-green-300 bg-green-100 text-green-800")}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={availableNow}
                  onChange={(e) => setAvailableNow(e.target.checked)}
                />
                <span className={`h-2 w-2 rounded-full ${availableNow ? "bg-green-600" : "bg-slate-300"}`} aria-hidden />
                Estou disponível agora
              </label>
              <label className={toggleChip(urgentWindow, "border-amber-300 bg-amber-100 text-amber-900")}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={urgentWindow}
                  onChange={(e) => setUrgentWindow(e.target.checked)}
                />
                Janela de teste urgente
              </label>
              {postType === "oferta" ? (
                <label className={toggleChip(growthContribution, "border-violet-300 bg-violet-50 text-violet-800")}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={growthContribution}
                    onChange={(e) => setGrowthContribution(e.target.checked)}
                  />
                  Contribuição de crescimento profissional
                </label>
              ) : (
                <label className={toggleChip(reverseAuction, "border-violet-300 bg-violet-50 text-violet-800")}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={reverseAuction}
                    onChange={(e) => setReverseAuction(e.target.checked)}
                  />
                  Leilão reverso
                </label>
              )}
            </div>
            {urgentWindow ? (
              <div className="max-w-[200px]">
                <label className="label" htmlFor="urgent_window_hours">
                  Horas da janela
                </label>
                <input
                  id="urgent_window_hours"
                  type="number"
                  min={1}
                  className="field"
                  value={urgentHours}
                  onChange={(e) => setUrgentHours(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                />
              </div>
            ) : null}
            <fieldset>
              <legend className="label">Dinâmica</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(DYNAMIC_KIND_LABELS) as DynamicKind[]).map((k) => (
                  <label key={k} className={pill(dynamicKind === k)}>
                    <input
                      type="radio"
                      name="dynamic_kind"
                      className="sr-only"
                      checked={dynamicKind === k}
                      onChange={() => setDynamicKind(k)}
                    />
                    {DYNAMIC_KIND_LABELS[k]}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-[13px] text-slate-500">
                Teste de Ideia avisa quem tem afinidade com as tags. Desafio Real abre um problema de verdade para quem quer resolver.
              </p>
            </fieldset>
          </section>

          <section className="card space-y-4 p-5 sm:p-6">
            {stepTitle(3, "Valor")}
            {postType === "oferta" ? (
              <div className="flex flex-wrap items-end gap-4">
                <div className="w-40">
                  <label className="label" htmlFor="estimated_hours">
                    Horas do serviço
                  </label>
                  <input
                    id="estimated_hours"
                    name="estimated_hours"
                    type="number"
                    min={1}
                    step={1}
                    className="field"
                    value={hours}
                    onChange={(e) => setHours(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                  />
                </div>
                <div className="flex min-h-[50px] items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4">
                  <CoinIcon size={22} />
                  <span className="text-lg font-extrabold">{formatTestacoins(hoursToTestacoins(hours))}</span>
                  <TestacoinsHint />
                </div>
                <p className="w-full text-[13px] text-slate-500">
                  Sem contagem automática de relógio. Seu saldo: {formatTestacoins(me.testacoins_balance)}.
                </p>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-slate-600">
                Busca não publica preço fechado. Os TestaCoins entram depois da conclusão e do OK,
                a partir das propostas recebidas. <TestacoinsHint />
              </p>
            )}
            <div className="max-w-xs">
              <label className="label" htmlFor="valor_referencia_brl">
                Quanto isso custaria fora do Me Testa? (opcional)
              </label>
              <input
                id="valor_referencia_brl"
                name="valor_referencia_brl"
                inputMode="decimal"
                className="field"
                placeholder="Ex: R$ 300"
              />
              <p className="mt-1 text-[13px] text-slate-500">
                Mostra em reais o valor que cada troca gera para os dois lados.
              </p>
            </div>
          </section>

          {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
          <button
            type="submit"
            className="inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-emerald-600 text-base font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Publicar no palco
          </button>
          {termsDone ? (
            <p className="text-center text-xs text-slate-500">
              Você aceitou os termos em{" "}
              {new Date(me.terms_accepted_at as string).toLocaleDateString("pt-BR")}.{" "}
              <Link href="/termos" className="underline">
                Ver termos
              </Link>
            </p>
          ) : null}
        </form>
      </div>
    </div>
  );
}
