"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { FieldHint } from "@/components/FieldHint";
import { IdentityVerificationForm } from "@/components/IdentityVerificationForm";
import { MyPosts } from "@/components/MyPosts";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { useApp } from "@/lib/app-store";
import { FIELD_HINTS } from "@/lib/focus-areas";
import { learnTagsFromText } from "@/lib/tags/catalog";
import type { ActingType } from "@/lib/types";

export default function ContaPage() {
  return (
    <Suspense>
      <ContaContent />
    </Suspense>
  );
}

function ContaContent() {
  const { me, updateProfile, acceptTerms, mode } = useApp();
  const draftJustSaved = useSearchParams().get("rascunho") === "1";
  const [saved, setSaved] = useState(false);

  if (!me) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Sua conta</h1>
        <Link href="/entrar" className="btn-primary">
          Entrar
        </Link>
      </div>
    );
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!me) return;
    const fd = new FormData(e.currentTarget);
    const bio = String(fd.get("bio") || "").trim() || null;
    if (bio) learnTagsFromText(bio);
    updateProfile({
      full_name: String(fd.get("full_name") || "").trim(),
      city: String(fd.get("city") || "").trim() || null,
      state_uf: String(fd.get("state_uf") || "")
        .trim()
        .toUpperCase()
        .slice(0, 2) || null,
      bio,
      acting_type: String(fd.get("acting_type") || "ambos") as ActingType,
      contact_channel: String(fd.get("contact_channel") || "").trim() || null,
    });
    if (fd.get("terms") === "on" && !me.terms_accepted_at) acceptTerms();
    setSaved(true);
  }

  return (
    <div className="stage-bg py-8 sm:py-10">
      <div className="page-shell max-w-xl mx-auto min-w-0">
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">Editar perfil</h1>
        <div className="mb-3">
          <TestacoinsBadge amount={me.testacoins_balance} label="Saldo" />
        </div>
        <p className="text-sm text-ink/60 mb-2">
          Conta de pessoa real · em cada troca você atua como Contratante ou Contratado.
        </p>
        <p className="text-sm text-ink/60 mb-6">
          Verificação: <strong className="text-ink">{me.verification_status}</strong>
          {me.suspended_at ? " · conta suspensa" : ""} · Reputação: ★ {me.reputation_avg.toFixed(1)} (
          {me.reputation_count})
        </p>
        {mode === "supabase" ? (
          <IdentityVerificationForm
            verificationStatus={me.verification_status}
            rejectionReason={me.verification_reason}
          />
        ) : me.verification_status !== "verificado" ? (
          <button
            type="button"
            className="btn-secondary text-sm mb-4"
            onClick={() => {
              updateProfile({ verification_status: "pendente" });
              setSaved(true);
            }}
          >
            Solicitar verificação de identidade
          </button>
        ) : null}

        <MyPosts draftJustSaved={draftJustSaved} />

        <form onSubmit={onSubmit} className="space-y-4 bg-white border border-ink/10 rounded-3xl p-6 sm:p-8">
          <div>
            <label className="label" htmlFor="full_name">
              Nome
            </label>
            <input
              id="full_name"
              name="full_name"
              required
              className="field"
              defaultValue={me.full_name}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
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
                maxLength={2}
                className="field"
                defaultValue={me.state_uf || ""}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="bio">
              Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              className="field"
              defaultValue={me.bio || ""}
              aria-describedby="hint-bio"
              placeholder={FIELD_HINTS.bio}
            />
            <FieldHint id="hint-bio">{FIELD_HINTS.bio}</FieldHint>
          </div>
          <div>
            <label className="label" htmlFor="acting_type">
              Tipo de atuação
            </label>
            <select
              id="acting_type"
              name="acting_type"
              className="field"
              defaultValue={me.acting_type}
            >
              <option value="oferecer">Oferecer</option>
              <option value="procurar">Procurar</option>
              <option value="ambos">Ambos</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="contact_channel">
              Canal de contato (revelado após aceite)
            </label>
            <input
              id="contact_channel"
              name="contact_channel"
              className="field"
              defaultValue={me.contact_channel || ""}
              placeholder="e-mail ou WhatsApp"
            />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="terms" className="mt-1" defaultChecked={!!me.terms_accepted_at} />
            <span>
              Aceito termos voluntários / sem vínculo / sem cobrança obrigatória. Verificação
              documental pode ser solicitada.
            </span>
          </label>
          <button type="submit" className="btn-primary w-full">
            Salvar perfil
          </button>
          {saved ? (
            <p className="text-sm font-semibold text-emerald-700 text-center">
              Perfil atualizado.{" "}
              <Link href={`/perfil/${me.id}`} className="underline">
                Ver público
              </Link>
            </p>
          ) : null}
        </form>
      </div>
    </div>
  );
}
