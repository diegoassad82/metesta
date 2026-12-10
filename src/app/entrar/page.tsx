"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TermsNotice } from "@/components/TermsNotice";
import { useApp } from "@/lib/app-store";
import { formatBrPhone, normalizeBrMobile } from "@/lib/identity/br-docs";
import { isDemoLoginEnabled, isMisconfiguredProduction } from "@/lib/supabase/config";

type Tab = "entrar" | "criar";

export default function EntrarPage() {
  const { me, signInLocal, signIn, signUp, acceptTerms, mode, ready } = useApp();
  const router = useRouter();
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [tab, setTab] = useState<Tab>("entrar");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const demoEnabled = isDemoLoginEnabled(mode);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("erro") === "confirmacao") {
      setError("Não foi possível confirmar o e-mail. O link pode ter expirado; tente entrar ou criar a conta de novo.");
    }
  }, []);

  useEffect(() => {
    if (!pending || !me) return;
    if (!me.terms_accepted_at) acceptTerms();
    router.push("/explorar");
  }, [pending, me, acceptTerms, router]);

  if (ready && isMisconfiguredProduction(mode)) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Login indisponível</h1>
        <p className="text-ink/60">
          Não foi possível conectar ao servidor de contas. Tente novamente em alguns minutos.
        </p>
      </div>
    );
  }

  if (me && !pending) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Você já está dentro</h1>
        <p className="text-ink/60 mb-6">Olá, {me.full_name}.</p>
        <Link href="/explorar" className="btn-primary">
          Ir para Explorar
        </Link>
      </div>
    );
  }

  function enterDemo(kind?: "member" | "admin") {
    signInLocal(kind);
    acceptTerms();
    router.push(kind === "admin" ? "/admin" : "/explorar");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setInfo("");
    const fd = new FormData(e.currentTarget);
    if (fd.get("terms") !== "on") {
      setError("Aceite os termos para continuar.");
      return;
    }
    if (mode === "local") {
      enterDemo();
      return;
    }
    if (tab === "criar" && mode === "supabase" && !normalizeBrMobile(String(fd.get("phone") || ""))) {
      setError("Informe um celular válido com DDD.");
      return;
    }
    const email = String(fd.get("email") || "");
    const password = String(fd.get("password") || "");
    setBusy(true);
    const res =
      tab === "entrar"
        ? await signIn(email, password)
        : await signUp({
            email,
            password,
            fullName: String(fd.get("full_name") || ""),
            phone: String(fd.get("phone") || ""),
          });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Não foi possível continuar.");
      return;
    }
    if (res.needsConfirmation) {
      setInfo(
        "Conta criada. Enviamos um link de ativação para o seu e-mail: clique nele para ativar a conta e depois entre."
      );
      setTab("entrar");
      return;
    }
    setPending(true);
  }

  return (
    <div className="stage-bg min-h-[70vh] px-4 py-14">
      <div className="max-w-md mx-auto bg-white border border-ink/10 rounded-3xl p-8 shadow-lg animate-rise">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Acesso</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">
          Entrar no Me Testa
        </h1>
        <p className="text-sm text-ink/60 mb-6 leading-relaxed">
          {mode === "local"
            ? "Modo demonstração: entre neste dispositivo para explorar o Me Testa."
            : "Entre com seu e-mail e senha ou crie sua conta."}
        </p>

        <TermsNotice />

        {mode === "supabase" ? (
          <div role="tablist" className="mt-5 grid grid-cols-2 gap-2">
            {(["entrar", "criar"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={tab === t ? "btn-primary text-sm" : "btn-ghost text-sm"}
                onClick={() => {
                  setTab(t);
                  setError("");
                }}
              >
                {t === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "supabase" ? (
            <>
              {tab === "criar" ? (
                <>
                  <label className="label block">
                    Nome completo
                    <input name="full_name" required minLength={3} autoComplete="name" className="field mt-1" />
                  </label>
                  <label className="label block">
                    Celular com DDD
                    <input
                      name="phone"
                      type="tel"
                      required
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="(11) 98765-4321"
                      className="field mt-1"
                      onChange={(e) => {
                        e.currentTarget.value = formatBrPhone(e.currentTarget.value);
                      }}
                    />
                  </label>
                </>
              ) : null}
              <label className="label block">
                E-mail
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="field mt-1"
                />
              </label>
              <label className="label block">
                Senha
                <input
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={tab === "entrar" ? "current-password" : "new-password"}
                  className="field mt-1"
                />
              </label>
            </>
          ) : null}

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="terms" className="mt-1" />
            <span>
              Tenho 18 anos ou mais. Li e aceito: troca entre membros da comunidade, sem vínculo empregatício, sem cobrança
              obrigatória e sem compartilhar dados sensíveis.
            </span>
          </label>

          {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
          {info ? <p className="text-sm font-semibold text-emerald-700">{info}</p> : null}

          <button type="submit" className="btn-primary w-full" disabled={busy || pending}>
            {mode === "local"
              ? "Continuar neste dispositivo"
              : busy || pending
                ? "Aguarde…"
                : tab === "entrar"
                  ? "Entrar"
                  : "Criar conta"}
          </button>
        </form>

        {demoEnabled ? (
          <div className="mt-3 space-y-2">
            {mode === "supabase" ? (
              <button type="button" className="btn-ghost w-full text-xs" onClick={() => enterDemo()}>
                Entrar em modo demonstração
              </button>
            ) : null}
            <button
              type="button"
              className="btn-ghost w-full text-xs"
              onClick={() => enterDemo("admin")}
            >
              Entrar na conta de moderação (demo)
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
