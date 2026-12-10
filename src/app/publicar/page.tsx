"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FieldHint } from "@/components/FieldHint";
import { TagPicker } from "@/components/TagPicker";
import { TermsNotice } from "@/components/TermsNotice";
import { TestacoinsNotice } from "@/components/TestacoinsNotice";
import { useApp } from "@/lib/app-store";
import { fetchAreaExtraction } from "@/lib/ai/client";
import { DYNAMIC_KIND_LABELS, type DynamicKind } from "@/lib/dynamics";
import { FIELD_HINTS } from "@/lib/focus-areas";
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
  const { me, createPost, acceptTerms } = useApp();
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
      termsAccepted: fd.get("terms") === "on",
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (!me.terms_accepted_at) acceptTerms();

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
    });
    if (!published.ok) {
      setError(published.error || "Não foi possível publicar.");
      return;
    }
    router.push(published.draft ? "/conta?rascunho=1#meus-anuncios" : "/explorar");
  }

  return (
    <div className="stage-bg py-8 sm:py-10">
      <div className="page-shell max-w-2xl mx-auto min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
          + Publicar
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">
          Cadastrar oportunidade
        </h1>
        <p className="text-ink/60 text-sm mb-6 leading-relaxed">
          Alternar entre <strong>Oferecer</strong> e <strong>Procurar / Validar</strong>. Sem nicho
          fixo — título, escopo, tags livres, modalidade, prazo e valor sugerido em Testacoins.
          Destaque para validação de ideias e ajuda com agentes, ao lado de design, planilhas e
          mentoria.
        </p>

        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-950 leading-relaxed">
          <p className="font-bold mb-1">Oferta = contribuição ao crescimento da comunidade</p>
          <p className="mb-2 text-[13px]">{RECIPROCITY_NOTICE}</p>
          <p className="text-[12px] font-semibold mb-1">Ideias de contribuição (não precisa ser serviço técnico complexo):</p>
          <ul className="text-[12px] list-disc pl-4 space-y-0.5">
            {PROFESSIONAL_GROWTH_CONTRIBUTIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-5 bg-white border border-ink/10 rounded-3xl p-6 sm:p-8 shadow-sm"
        >
          <fieldset>
            <legend className="label">Tipo</legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["oferta", "O que eu ofereço / sei fazer"],
                  ["busca", "O que eu procuro / quero validar"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="post_type"
                    className="peer sr-only"
                    checked={postType === value}
                    onChange={() => setPostType(value)}
                  />
                  <span className="block rounded-xl border-2 border-ink/10 p-3 text-sm font-semibold peer-checked:border-emerald-600 peer-checked:bg-emerald-50">
                    {label}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold text-emerald-800">
              {postType === "oferta" ? "Você como Contratado" : "Você como Contratante"} nesta publicação.
            </p>
          </fieldset>

          {postType === "oferta" ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-950 leading-snug">
              Sua oferta pode ser mentoria, revisão de currículo/portfólio/pitch, simulação de
              entrevista ou feedback de mercado — com valor em Testacoins registrado. Isso libera
              novos acordos de consumo após a 1.ª entrega concluída.
            </div>
          ) : null}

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
              placeholder="Ex.: Ofereço revisão de planilha de fluxo de caixa"
            />
            <FieldHint id="hint-title">{FIELD_HINTS.title}</FieldHint>
          </div>
          <div>
            <label className="label" htmlFor="category">
              Área / categoria (livre)
            </label>
            <input
              id="category"
              name="category"
              className="field"
              aria-describedby="hint-category"
              placeholder="Ex.: Design, Validação de Ideias, Agentes de IA"
            />
            <FieldHint id="hint-category">{FIELD_HINTS.category}</FieldHint>
          </div>

          <TagPicker
            tags={tags}
            onChange={setTags}
            corpus={[title, whatToTest, whereFails, expectedReturn].filter(Boolean)}
          />

          <div>
            <label className="label" htmlFor="description">
              Descrição objetiva do escopo / cenário
            </label>
            <textarea
              id="description"
              name="description"
              required
              rows={4}
              className="field"
              aria-describedby="hint-description"
              placeholder="Ex.: Faço edição de vídeo curto para redes sociais"
            />
            <FieldHint id="hint-description">{FIELD_HINTS.description}</FieldHint>
            <button
              type="button"
              className="mt-2 text-xs font-bold text-emerald-700 underline"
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
              Sugerir tags/área com assistente (fallback local se offline)
            </button>
          </div>

          <fieldset className="rounded-2xl border border-ink/10 bg-surface/60 p-4 space-y-3">
            <legend className="label px-1">
              Roteiro de Validação em 3 Pontos{" "}
              <span className="font-normal text-ink/50">(opcional)</span>
            </legend>
            <p className="text-[11px] text-ink/55 leading-snug">
              Ideal para buscas de teste/validação. Ajuda quem vai executar a entender o cenário.
            </p>
            <div>
              <label className="label" htmlFor="validation_what">
                O que testar
              </label>
              <input
                id="validation_what"
                className="field"
                value={whatToTest}
                onChange={(e) => setWhatToTest(e.target.value)}
                placeholder="Ex.: onboarding até a 1ª ação de valor"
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
                placeholder="Ex.: confirmação de e-mail / empty state"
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
                placeholder="Ex.: 3 fricções priorizadas + prints"
              />
            </div>
          </fieldset>

          {postType === "oferta" ? (
            <label className="flex items-start gap-2 text-sm text-ink/80">
              <input
                type="checkbox"
                className="mt-1"
                checked={growthContribution}
                onChange={(e) => setGrowthContribution(e.target.checked)}
              />
              <span>
                Esta é uma <strong>contribuição de crescimento profissional</strong> (mentoria,
                revisão de currículo/portfólio/pitch, simulação de entrevista ou feedback prático).
              </span>
            </label>
          ) : null}
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label" htmlFor="format">
                Formato
              </label>
              <select
                id="format"
                className="field"
                value={format}
                onChange={(e) => setFormat(e.target.value as FormatType)}
              >
                <option value="remoto">Remoto</option>
                <option value="presencial">Presencial</option>
                <option value="hibrido">Híbrido</option>
              </select>
            </div>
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
          </div>
          <div>
            <label className="label" htmlFor="availability">
              Disponibilidade / prazo
            </label>
            <input
              id="availability"
              name="availability"
              className="field"
              placeholder="Ex.: 2 sessões/semana · próximas 10 dias"
            />
          </div>

          <fieldset>
            <legend className="label">Dinâmica ativa</legend>
            <div className="grid sm:grid-cols-3 gap-2">
              {(Object.keys(DYNAMIC_KIND_LABELS) as DynamicKind[]).map((k) => (
                <label key={k} className="cursor-pointer">
                  <input
                    type="radio"
                    name="dynamic_kind"
                    className="peer sr-only"
                    checked={dynamicKind === k}
                    onChange={() => setDynamicKind(k)}
                  />
                  <span className="block rounded-xl border-2 border-ink/10 p-2.5 text-xs font-semibold text-center peer-checked:border-emerald-600 peer-checked:bg-emerald-50">
                    {DYNAMIC_KIND_LABELS[k]}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-ink/55 leading-relaxed">
              Relâmpago notifica quem tem afinidade nas tags; Desafio abre escopo para resolvedores
              brilharem. Padrão cobre o restante do palco.
            </p>
          </fieldset>

          <label className="flex items-start gap-2 text-sm text-ink/80">
            <input
              type="checkbox"
              className="mt-1"
              checked={availableNow}
              onChange={(e) => setAvailableNow(e.target.checked)}
            />
            <span>Estou disponível agora.</span>
          </label>
          <label className="flex items-start gap-2 text-sm text-ink/80">
            <input
              type="checkbox"
              className="mt-1"
              checked={urgentWindow}
              onChange={(e) => setUrgentWindow(e.target.checked)}
            />
            <span>
              <strong>Janela de teste urgente.</strong> Marca um prazo curto para validação rápida.
            </span>
          </label>
          {urgentWindow ? (
            <div>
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
          {postType === "busca" ? (
            <label className="flex items-start gap-2 text-sm text-ink/80">
              <input
                type="checkbox"
                className="mt-1"
                checked={reverseAuction}
                onChange={(e) => setReverseAuction(e.target.checked)}
              />
              <span>
                <strong>Leilão reverso.</strong> Quem oferece envia horas e escopo para você comparar.
              </span>
            </label>
          ) : null}

          {postType === "oferta" ? (
            <div>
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
              <p className="mt-2 text-[11px] text-ink/55 leading-relaxed">
                Registradas como {formatTestacoins(hoursToTestacoins(hours))}. Sem contagem
                automática de relógio. Seu saldo: {formatTestacoins(me.testacoins_balance)}.
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-ink/55 leading-relaxed">
              Busca não publica preço fechado. Os Testacoins entram depois da conclusão e do OK,
              a partir das propostas recebidas.
            </p>
          )}

          <TestacoinsNotice compact />
          <TermsNotice />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="terms" className="mt-1" />
            <span>
              Confirmo publicação voluntária, sem vínculo empregatício, sem cobrança obrigatória e
              compromisso de não compartilhar dados sensíveis/sigilosos durante testes.
            </span>
          </label>
          {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
          <button type="submit" className="btn-primary w-full">
            Publicar no palco
          </button>
        </form>
      </div>
    </div>
  );
}
