"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/app-store";
import {
  ALVO_ESTAGIOS,
  ALVO_TIPOS,
  CANAIS,
  CANAL_LABEL,
  ESTAGIO_LABEL,
  ITEM_STATUS,
  ITEM_TIPOS,
  countBy,
  origemLabel,
  type MarketingAlvo,
  type MarketingItem,
} from "@/lib/marketing";
import { resumoAgentes, type AgenteStatus } from "@/lib/marketing/agentes";

type OrigemRow = {
  indicado_por: string | null;
  utm_source: string | null;
  email_etapa: number;
  descadastrado_em: string | null;
  created_at: string;
};
type NecessidadeRow = { nome: string | null; codigo: string; sei_fazer: string | null; preciso_de: string | null };
type Data = {
  itens: MarketingItem[];
  alvos: MarketingAlvo[];
  origem: OrigemRow[];
  listaEspera: string[];
  necessidades?: NecessidadeRow[];
};
type Tab = "agentes" | "fila" | "calendario" | "prospeccao" | "painel";

const TABS: Array<[Tab, string]> = [
  ["agentes", "Agentes"],
  ["fila", "Fila de aprovação"],
  ["calendario", "Calendário"],
  ["prospeccao", "Prospecção"],
  ["painel", "Painel"],
];

const DAY = 24 * 60 * 60 * 1000;
const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";

async function api(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/marketing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await res.json().catch(() => ({ ok: false, error: "falha de rede" }))) as { ok: boolean; error?: string };
}

export default function MarketingAdminPage() {
  const { ready, me, isAdmin } = useApp();
  const [tab, setTab] = useState<Tab>("agentes");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/marketing", { cache: "no-store" });
    const json = await res.json().catch(() => null);
    if (!json?.ok) {
      setError(json?.error || "Painel disponível só com o Supabase configurado.");
      return;
    }
    setError("");
    setData(json as Data);
  }, []);

  useEffect(() => {
    if (ready && me && isAdmin) void load();
  }, [ready, me, isAdmin, load]);

  async function act(body: Record<string, unknown>) {
    const res = await api(body);
    if (!res.ok) setError(res.error || "Não foi possível salvar.");
    await load();
  }

  if (!ready) return <div className="max-w-lg mx-auto px-4 py-16 text-center text-ink/50">Carregando…</div>;
  if (!me || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Área restrita</h1>
        <p className="text-ink/60 mb-6">O painel de marketing é só para a moderação.</p>
        <Link href="/admin" className="btn-primary">
          Ir para a moderação
        </Link>
      </div>
    );
  }

  return (
    <div className="stage-bg min-h-[70vh] px-4 sm:px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
            <Link href="/admin">Admin</Link> · Marketing
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Agentes de marketing</h1>
          <p className="text-sm text-ink/60 mt-2 leading-relaxed">
            Os agentes deixam rascunhos aqui. Nada é publicado sem aprovação, e tudo sai só pelos perfis do Me
            Testa (LinkedIn, Instagram, TikTok).
          </p>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Seções do painel">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className={`rounded-full px-4 py-2 text-sm font-bold border ${
                tab === key ? "bg-ink text-white border-ink" : "bg-white border-ink/15 text-ink/70"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p> : null}
        {!data ? (
          <p className="text-ink/50">Carregando dados…</p>
        ) : tab === "agentes" ? (
          <Agentes data={data} irParaFila={() => setTab("fila")} />
        ) : tab === "fila" ? (
          <Fila itens={data.itens} act={act} />
        ) : tab === "calendario" ? (
          <Calendario itens={data.itens} />
        ) : tab === "prospeccao" ? (
          <Prospeccao alvos={data.alvos} act={act} />
        ) : (
          <Painel data={data} />
        )}
      </div>
    </div>
  );
}

type Act = (body: Record<string, unknown>) => Promise<void>;

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-3xl border border-ink/10 bg-white p-5 space-y-3">{children}</section>;
}

function Fila({ itens, act }: { itens: MarketingItem[]; act: Act }) {
  const [status, setStatus] = useState<string>("rascunho");
  const visible = itens.filter((i) => i.status === status);
  return (
    <div className="space-y-4">
      <NovoItem act={act} />
      <div className="flex flex-wrap gap-2">
        {ITEM_STATUS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1 text-xs font-bold border ${
              status === s ? "bg-emerald-700 text-white border-emerald-700" : "border-ink/15 text-ink/60"
            }`}
          >
            {s} ({itens.filter((i) => i.status === s).length})
          </button>
        ))}
      </div>
      {visible.length === 0 ? <p className="text-sm text-ink/50">Nada aqui.</p> : null}
      {visible.map((item) => (
        <ItemCard key={item.id} item={item} act={act} />
      ))}
    </div>
  );
}

function NovoItem({ act }: { act: Act }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        Novo rascunho
      </button>
    );
  }
  return (
    <Card>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          await act({ kind: "item", action: "create", data: Object.fromEntries(fd.entries()) });
          setOpen(false);
        }}
      >
        <div className="grid sm:grid-cols-3 gap-2">
          <select name="canal" className="field" aria-label="Canal">
            {CANAIS.map((c) => (
              <option key={c} value={c}>
                {CANAL_LABEL[c]}
              </option>
            ))}
          </select>
          <select name="tipo" className="field" aria-label="Tipo">
            {ITEM_TIPOS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input name="agente" className="field" placeholder="Agente (ex.: redator)" defaultValue="redator" />
        </div>
        <input name="titulo" className="field" placeholder="Título interno" required />
        <textarea name="texto" className="field min-h-[140px]" placeholder="Texto do post, roteiro ou mensagem" />
        <input name="arte_url" className="field" placeholder="Link da arte no Canva (opcional)" />
        <div className="flex gap-2">
          <button className="btn-primary">Salvar rascunho</button>
          <button type="button" className="text-sm font-semibold text-ink/60" onClick={() => setOpen(false)}>
            Cancelar
          </button>
        </div>
      </form>
    </Card>
  );
}

function ItemCard({ item, act }: { item: MarketingItem; act: Act }) {
  const [editing, setEditing] = useState(false);
  const [texto, setTexto] = useState(item.texto);
  const [motivo, setMotivo] = useState("");
  const [quando, setQuando] = useState("");
  const update = (data: Record<string, unknown>) => act({ kind: "item", action: "update", id: item.id, data });

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink/50">
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">{CANAL_LABEL[item.canal]}</span>
        <span>{item.tipo}</span>
        <span>· {item.agente}</span>
        <span>· {fmt(item.created_at)}</span>
        {item.agendado_para ? <span>· agendado {fmt(item.agendado_para)}</span> : null}
      </div>
      <h3 className="font-bold">{item.titulo || "(sem título)"}</h3>
      {editing ? (
        <textarea className="field min-h-[160px]" value={texto} onChange={(e) => setTexto(e.target.value)} />
      ) : (
        <p className="whitespace-pre-wrap text-sm text-ink/80">{item.texto}</p>
      )}
      {item.arte_url ? (
        <a href={item.arte_url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-emerald-700 underline">
          Abrir arte
        </a>
      ) : null}
      {item.motivo ? <p className="text-xs text-red-700">Motivo: {item.motivo}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <button type="button" className="btn-primary" onClick={() => update({ texto }).then(() => setEditing(false))}>
            Salvar texto
          </button>
        ) : (
          <button type="button" className="rounded-xl border border-ink/15 px-3 py-2 text-sm font-semibold" onClick={() => setEditing(true)}>
            Editar
          </button>
        )}
        <button
          type="button"
          className="rounded-xl border border-ink/15 px-3 py-2 text-sm font-semibold"
          onClick={() => void navigator.clipboard?.writeText(item.texto)}
        >
          Copiar texto
        </button>
        {item.status === "rascunho" ? (
          <>
            <button type="button" className="btn-primary" onClick={() => update({ status: "aprovado", motivo: null })}>
              Aprovar
            </button>
            <input className="field max-w-[220px]" placeholder="Motivo da rejeição" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            <button
              type="button"
              className="rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
              disabled={!motivo.trim()}
              onClick={() => update({ status: "rejeitado", motivo })}
            >
              Rejeitar
            </button>
          </>
        ) : null}
        {item.status === "aprovado" ? (
          <>
            <input type="datetime-local" className="field max-w-[220px]" aria-label="Agendado para" value={quando} onChange={(e) => setQuando(e.target.value)} />
            <button
              type="button"
              className="btn-primary disabled:opacity-50"
              disabled={!quando}
              onClick={() => update({ status: "agendado", agendado_para: new Date(quando).toISOString() })}
            >
              Marcar agendado
            </button>
          </>
        ) : null}
        {item.status === "aprovado" || item.status === "agendado" ? (
          <button type="button" className="rounded-xl border border-ink/15 px-3 py-2 text-sm font-semibold" onClick={() => update({ status: "publicado" })}>
            Marcar publicado
          </button>
        ) : null}
        {item.status === "rejeitado" ? (
          <button type="button" className="rounded-xl border border-ink/15 px-3 py-2 text-sm font-semibold" onClick={() => update({ status: "rascunho" })}>
            Voltar para rascunho
          </button>
        ) : null}
      </div>
    </Card>
  );
}

function Calendario({ itens }: { itens: MarketingItem[] }) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 14 }, (_, i) => new Date(start.getTime() + i * DAY));
  const scheduled = itens.filter((i) => i.agendado_para && (i.status === "agendado" || i.status === "publicado"));
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
      {days.map((d) => {
        const list = scheduled.filter((i) => new Date(i.agendado_para as string).toDateString() === d.toDateString());
        return (
          <div key={d.toISOString()} className="rounded-2xl border border-ink/10 bg-white p-3 min-h-[110px]">
            <p className="text-xs font-bold text-ink/50">
              {d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}
            </p>
            {list.map((i) => (
              <p key={i.id} className="mt-1 text-xs">
                <span className="font-bold">{CANAL_LABEL[i.canal]}</span> {i.titulo}
                {i.status === "publicado" ? " ✓" : ""}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function Prospeccao({ alvos, act }: { alvos: MarketingAlvo[]; act: Act }) {
  return (
    <div className="space-y-4">
      <Card>
        <form
          className="grid sm:grid-cols-3 gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            await act({ kind: "alvo", action: "create", data: Object.fromEntries(new FormData(form).entries()) });
            form.reset();
          }}
        >
          <input name="nome" className="field" placeholder="Empresa ou comunidade" required />
          <select name="tipo" className="field" aria-label="Tipo de alvo">
            {ALVO_TIPOS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input name="link" className="field" placeholder="Link" />
          <input name="pessoa" className="field" placeholder="Pessoa" />
          <input name="cargo" className="field" placeholder="Cargo" />
          <button className="btn-primary">Adicionar alvo</button>
        </form>
      </Card>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {ALVO_ESTAGIOS.map((estagio) => (
          <div key={estagio} className="rounded-2xl bg-ink/[0.03] p-2 space-y-2">
            <p className="px-1 text-xs font-bold uppercase tracking-wider text-ink/50">
              {ESTAGIO_LABEL[estagio]} ({alvos.filter((a) => a.estagio === estagio).length})
            </p>
            {alvos
              .filter((a) => a.estagio === estagio)
              .map((a) => (
                <div key={a.id} className="rounded-xl border border-ink/10 bg-white p-3 text-sm space-y-1">
                  <p className="font-bold">{a.link ? <a href={a.link} target="_blank" rel="noreferrer" className="underline">{a.nome}</a> : a.nome}</p>
                  {a.pessoa ? <p className="text-xs text-ink/60">{a.pessoa}{a.cargo ? ` · ${a.cargo}` : ""}</p> : null}
                  {a.proximo_passo ? <p className="text-xs">Próximo: {a.proximo_passo}</p> : null}
                  {a.mensagem_sugerida ? (
                    <button type="button" className="text-xs font-semibold text-emerald-700 underline" onClick={() => void navigator.clipboard?.writeText(a.mensagem_sugerida || "")}>
                      Copiar mensagem sugerida
                    </button>
                  ) : null}
                  <select
                    className="field text-xs"
                    aria-label={`Estágio de ${a.nome}`}
                    value={a.estagio}
                    onChange={(e) => act({ kind: "alvo", action: "update", id: a.id, data: { estagio: e.target.value } })}
                  >
                    {ALVO_ESTAGIOS.map((s) => (
                      <option key={s} value={s}>
                        {ESTAGIO_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-white px-3 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">{label}</p>
      <p className="font-display text-2xl font-extrabold text-ink">{value}</p>
    </div>
  );
}

function Painel({ data }: { data: Data }) {
  const now = Date.now();
  const semana = data.listaEspera.filter((d) => now - Date.parse(d) < 7 * DAY).length;
  const origens = useMemo(() => countBy(data.origem, origemLabel), [data.origem]);
  const agentes = useMemo(() => {
    const last = new Map<string, string>();
    for (const i of data.itens) if (!last.has(i.agente)) last.set(i.agente, i.created_at);
    return [...last.entries()];
  }, [data.itens]);
  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Lista VIP (total)" value={data.listaEspera.length} />
        <Stat label="Últimos 7 dias" value={semana} />
        <Stat label="Vieram por indicação" value={data.origem.filter((o) => o.indicado_por).length} />
        <Stat label="Parceiras" value={data.alvos.filter((a) => a.estagio === "parceira").length} />
        <Stat label="Rascunhos na fila" value={data.itens.filter((i) => i.status === "rascunho").length} />
        <Stat label="Publicados" value={data.itens.filter((i) => i.status === "publicado").length} />
        <Stat label="Alvos mapeados" value={data.alvos.length} />
        <Stat label="Descadastrados" value={data.origem.filter((o) => o.descadastrado_em).length} />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-bold">Inscritos por origem</h2>
          {origens.length === 0 ? <p className="text-sm text-ink/50">Sem dados de origem ainda.</p> : null}
          {origens.map((o) => (
            <p key={o.key} className="flex justify-between text-sm">
              <span>{o.key}</span>
              <span className="font-bold">{o.total}</span>
            </p>
          ))}
        </Card>
        <Card>
          <h2 className="font-bold">Sei fazer / Preciso de</h2>
          <p className="text-xs text-ink/50">Use para combinar as primeiras trocas e o &quot;Match da semana&quot;.</p>
          {!data.necessidades?.length ? <p className="text-sm text-ink/50">Ninguém respondeu ainda.</p> : null}
          <ul className="max-h-80 space-y-2 overflow-auto">
            {(data.necessidades ?? []).map((n) => (
              <li key={n.codigo} className="border-t border-ink/5 pt-2 text-sm">
                <p className="font-bold">{n.nome || n.codigo}</p>
                {n.sei_fazer ? <p>Sabe: {n.sei_fazer}</p> : null}
                {n.preciso_de ? <p className="text-ink/70">Precisa: {n.preciso_de}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-bold">Última entrega de cada agente</h2>
          {agentes.length === 0 ? <p className="text-sm text-ink/50">Nenhum rascunho ainda.</p> : null}
          {agentes.map(([agente, quando]) => (
            <p key={agente} className="flex justify-between text-sm">
              <span>{agente}</span>
              <span className="text-ink/60">{fmt(quando)}</span>
            </p>
          ))}
        </Card>
      </div>
    </div>
  );
}

const STATUS_STYLE: Record<AgenteStatus, [string, string]> = {
  ativo: ["Ativo", "bg-emerald-100 text-emerald-800"],
  parado: ["Parado", "bg-amber-100 text-amber-800"],
  aguardando: ["Aguardando 1ª entrega", "bg-ink/5 text-ink/60"],
};

function Agentes({ data, irParaFila }: { data: Data; irParaFila: () => void }) {
  const agentes = resumoAgentes(data.itens, data.alvos, data.origem);
  const naFila = data.itens.filter((i) => i.status === "rascunho").length;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink/60">
        {agentes.filter((a) => a.status === "ativo").length} de {agentes.length} agentes entregaram nos últimos 7 dias.{" "}
        {naFila ? (
          <button type="button" className="font-semibold text-emerald-700 underline" onClick={irParaFila}>
            {naFila} rascunho(s) esperando sua aprovação
          </button>
        ) : (
          "Nenhum rascunho esperando aprovação."
        )}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {agentes.map((a) => {
          const [label, style] = STATUS_STYLE[a.status];
          return (
            <section key={a.id} className="rounded-3xl border border-ink/10 bg-white p-5 space-y-2" aria-label={a.nome}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold">
                  <span className="text-ink/40">{a.numero}</span> {a.nome}
                </h2>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${style}`}>{label}</span>
              </div>
              <p className="text-sm text-ink/70">{a.funcao}</p>
              <p className="text-xs text-ink/50">Ferramenta: {a.ferramenta}</p>
              <p className="text-xs text-ink/50">Aprovação: {a.aprovacao}</p>
              <p className="text-xs font-semibold text-ink/70">
                {a.entregas} entrega(s){a.ultima ? ` · última em ${fmt(a.ultima)}` : ""}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
