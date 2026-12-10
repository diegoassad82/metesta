"use client";

import Link from "next/link";
import { useState } from "react";
import { ADMIN_REAUTH_PHRASE, isAdminReauthFresh } from "@/lib/access";
import { AdminQueues } from "@/components/AdminQueues";
import { useApp } from "@/lib/app-store";
import type { AdminAction } from "@/lib/repositories/local-data";

export default function AdminPage() {
  const {
    ready,
    me,
    isAdmin,
    profiles,
    posts,
    reviews,
    reports,
    connections,
    auditLog,
    adminReauthUntil,
    confirmAdminReauth,
    adminAction,
    mode,
  } = useApp();
  const [phrase, setPhrase] = useState("");
  const [reason, setReason] = useState("");
  const [flash, setFlash] = useState("");

  if (!ready) {
    return <div className="max-w-lg mx-auto px-4 py-16 text-center text-ink/50">Carregando…</div>;
  }

  if (!me) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Moderação</h1>
        <p className="text-ink/60 mb-6">Entre com a conta de moderação para continuar.</p>
        <Link href="/entrar" className="btn-primary">
          Entrar
        </Link>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Área restrita</h1>
        <p className="text-ink/60 mb-6">
          A moderação é uma conta separada. Um membro não eleva o próprio papel por aqui.
        </p>
        <Link href="/explorar" className="btn-primary">
          Voltar ao explorar
        </Link>
      </div>
    );
  }

  const fresh = isAdminReauthFresh(adminReauthUntil);
  const openReports = reports.filter((r) => r.status === "aberta");
  const pendingVerification = profiles.filter(
    (p) => p.id !== me.id && p.verification_status === "pendente"
  );
  const suspended = profiles.filter((p) => p.suspended_at);
  const activePosts = posts.filter((p) => p.is_active);

  function run(action: AdminAction) {
    const res = adminAction({ ...action, reason: reason.trim() });
    setFlash(res.ok ? "Ação registrada no log." : res.error || "Não foi possível executar.");
  }

  return (
    <div className="stage-bg min-h-[70vh] px-4 sm:px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Admin</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Moderação</h1>
          <p className="text-sm text-ink/60 mt-2 leading-relaxed">
            Ações sensíveis exigem confirmação desta sessão e gravam ator, ação, alvo, motivo e
            horário. O papel não muda pelo formulário de perfil.
          </p>
          <Link href="/admin/marketing" className="mt-3 inline-block text-sm font-bold text-emerald-700 underline">
            Agentes de marketing →
          </Link>
        </div>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ["Membros", profiles.length],
            ["Publicações ativas", activePosts.length],
            ["Denúncias abertas", openReports.length],
            ["Contas suspensas", suspended.length],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-ink/10 bg-white px-3 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">{label}</p>
              <p className="font-display text-2xl font-extrabold text-ink">{value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6 space-y-3">
          <h2 className="font-bold text-lg">Sessão de moderação</h2>
          {fresh ? (
            <p className="text-sm text-emerald-800">
              Sessão confirmada até {new Date(adminReauthUntil || "").toLocaleTimeString("pt-BR")}.
            </p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const res = confirmAdminReauth(phrase);
                setFlash(res.ok ? "Sessão de moderação confirmada." : res.error || "Falha na confirmação.");
              }}
            >
              <p className="text-sm text-ink/70 leading-relaxed">
                Digite <strong>{ADMIN_REAUTH_PHRASE}</strong> para liberar ações pelos próximos 15
                minutos. No banco, a mesma trava exige sessão admin válida.
              </p>
              <input
                className="field"
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
                aria-label="Confirmação da sessão de moderação"
              />
              <button type="submit" className="btn-primary text-sm">
                Confirmar sessão
              </button>
            </form>
          )}
          <label className="block text-sm">
            <span className="label">Motivo da próxima ação</span>
            <textarea
              className="field mt-1"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Motivo visível no log"
            />
          </label>
          {flash ? <p className="text-sm font-semibold text-emerald-800">{flash}</p> : null}
        </section>

        <section className="space-y-3">
          <h2 className="font-bold text-lg">Denúncias abertas</h2>
          {openReports.length ? (
            openReports.map((r) => (
              <article key={r.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                <p className="text-xs font-bold uppercase text-amber-800">
                  {r.target_type} · {r.target_id}
                </p>
                <p className="text-sm mt-1">{r.reason}</p>
                <button
                  type="button"
                  className="btn-secondary text-xs mt-3"
                  onClick={() => run({ type: "resolve_report", targetId: r.id, reason })}
                >
                  Resolver
                </button>
              </article>
            ))
          ) : (
            <p className="text-sm text-ink/50">Nenhuma denúncia aberta.</p>
          )}
        </section>

        {mode === "supabase" ? <AdminQueues /> : null}

        {mode !== "supabase" ? (
          <section className="space-y-3">
            <h2 className="font-bold text-lg">Verificação pendente</h2>
            {pendingVerification.length ? (
              pendingVerification.map((p) => (
                <article key={p.id} className="rounded-2xl border border-ink/10 bg-white p-4 flex flex-wrap gap-2 items-center justify-between">
                  <p className="text-sm font-semibold">{p.full_name}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn-primary text-xs"
                      onClick={() =>
                        run({ type: "set_verification", targetId: p.id, status: "verificado", reason })
                      }
                    >
                      Verificar
                    </button>
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      onClick={() =>
                        run({ type: "set_verification", targetId: p.id, status: "rejeitado", reason })
                      }
                    >
                      Recusar
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="text-sm text-ink/50">Nenhuma solicitação pendente.</p>
            )}
          </section>
        ) : null}

        <section className="space-y-3">
          <h2 className="font-bold text-lg">Contas e publicações</h2>
          {profiles
            .filter((p) => p.id !== me.id)
            .slice(0, 8)
            .map((p) => (
              <article key={p.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                <p className="text-sm font-semibold">
                  {p.full_name}{" "}
                  <span className="text-ink/45 font-normal">
                    · {p.role === "admin" ? "admin" : "membro"}
                    {p.suspended_at ? " · suspensa" : ""}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {p.suspended_at ? (
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      onClick={() => run({ type: "reactivate", targetId: p.id, reason })}
                    >
                      Reativar
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      onClick={() => run({ type: "suspend", targetId: p.id, reason })}
                    >
                      Suspender
                    </button>
                  )}
                </div>
              </article>
            ))}
          {activePosts.slice(0, 5).map((p) => (
            <article key={p.id} className="rounded-2xl border border-ink/10 bg-white p-4 flex flex-wrap justify-between gap-2">
              <p className="text-sm">{p.title}</p>
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => run({ type: "hide_post", targetId: p.id, reason })}
              >
                Ocultar
              </button>
            </article>
          ))}
          {reviews
            .filter((r) => !r.is_hidden)
            .slice(0, 3)
            .map((r) => (
              <article key={r.id} className="rounded-2xl border border-ink/10 bg-white p-4 flex flex-wrap justify-between gap-2">
                <p className="text-sm">Avaliação ★ {r.rating}</p>
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  onClick={() => run({ type: "hide_review", targetId: r.id, reason })}
                >
                  Ocultar avaliação
                </button>
              </article>
            ))}
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg">Conclusões recentes</h2>
          {connections
            .filter((c) => c.status === "concluida")
            .slice(0, 6)
            .map((c) => (
              <p key={c.id} className="text-sm text-ink/70">
                {c.post?.title || c.post_id} · {c.testacoins_amount} TestaCoins · {c.status}
              </p>
            ))}
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-lg">Log administrativo</h2>
          {auditLog.length ? (
            auditLog.slice(0, 12).map((row) => (
              <article key={row.id} className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-xs">
                <p className="font-semibold text-ink">
                  {row.action} · {row.target_type} · {row.target_id}
                </p>
                <p className="text-ink/60">
                  {row.reason} · {new Date(row.created_at).toLocaleString("pt-BR")}
                </p>
              </article>
            ))
          ) : (
            <p className="text-sm text-ink/50">Nenhuma ação administrativa ainda.</p>
          )}
        </section>
      </div>
    </div>
  );
}
