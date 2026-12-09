"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TagPicker } from "@/components/TagPicker";
import { TermsNotice } from "@/components/TermsNotice";
import { useApp } from "@/lib/app-store";
import { validatePostForm } from "@/lib/validations";
import type { FormatType, PostType } from "@/lib/types";

export default function PublicarPage() {
  const { me, createPost, acceptTerms } = useApp();
  const router = useRouter();
  const [postType, setPostType] = useState<PostType>("oferta");
  const [format, setFormat] = useState<FormatType>("remoto");
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState("");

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
    const title = String(fd.get("title") || "").trim();
    const description = String(fd.get("description") || "").trim();
    const check = validatePostForm({
      title,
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

    createPost({
      title,
      post_type: postType,
      category: String(fd.get("category") || "").trim(),
      tags,
      description,
      format,
      availability: String(fd.get("availability") || "").trim(),
      city: String(fd.get("city") || me.city || "").trim(),
      state_uf: String(fd.get("state_uf") || me.state_uf || "")
        .trim()
        .toUpperCase()
        .slice(0, 2),
    });
    router.push("/explorar");
  }

  return (
    <div className="stage-bg px-4 sm:px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">
          Cadastrar oportunidade
        </h1>
        <p className="text-ink/60 text-sm mb-8 leading-relaxed">
          Diga o que você <strong>oferece</strong> ou o que <strong>procura</strong>. Sem nicho
          fixo — título, escopo, tags livres e formato. Pessoas reais conectando com pessoas reais.
        </p>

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
          </fieldset>

          <div>
            <label className="label" htmlFor="title">
              Título
            </label>
            <input id="title" name="title" required minLength={3} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="category">
              Área / categoria (livre)
            </label>
            <input
              id="category"
              name="category"
              className="field"
              placeholder="Ex.: UX, Finanças, Atendimento, IA"
            />
          </div>

          <TagPicker tags={tags} onChange={setTags} />

          <div>
            <label className="label" htmlFor="description">
              Descrição objetiva do escopo / cenário
            </label>
            <textarea id="description" name="description" required rows={4} className="field" />
          </div>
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
