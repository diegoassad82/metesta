/** Os 7 agentes do plano de marketing e o status calculado pelo que já entregaram. */

export type AgenteId = "redator" | "designer" | "publicador" | "nutricao" | "prospector" | "atendimento" | "analista";

export type AgenteDef = {
  id: AgenteId;
  numero: number;
  nome: string;
  funcao: string;
  ferramenta: string;
  aprovacao: string;
};

export const AGENTES: AgenteDef[] = [
  { id: "redator", numero: 1, nome: "Redator-chefe", funcao: "Calendário e textos de posts, roteiros de vídeo curto e carrosséis", ferramenta: "Claude", aprovacao: "Você aprova cada post na fila" },
  { id: "designer", numero: 2, nome: "Designer", funcao: "Artes, carrosséis e vídeos com o kit da marca", ferramenta: "Claude + Canva", aprovacao: "Você aprova a arte junto com o post" },
  { id: "publicador", numero: 3, nome: "Publicador", funcao: "Agenda o que foi aprovado no LinkedIn, Instagram e TikTok do Me Testa", ferramenta: "Buffer", aprovacao: "Só agenda o que já foi aprovado" },
  { id: "nutricao", numero: 4, nome: "Nutrição da Lista VIP", funcao: "Sequência de e-mails: boas-vindas, como funciona, convite e lançamento", ferramenta: "Supabase + Resend", aprovacao: "Automático, com textos aprovados" },
  { id: "prospector", numero: 5, nome: "Prospector de parcerias", funcao: "Mapeia empresas, comunidades e criadores e escreve a mensagem de cada um", ferramenta: "Claude + Gemini", aprovacao: "Você envia, pelos perfis do Me Testa" },
  { id: "atendimento", numero: 6, nome: "Atendimento", funcao: "Rascunha respostas a comentários, DMs e e-mails; mantém o FAQ", ferramenta: "Claude", aprovacao: "Você responde" },
  { id: "analista", numero: 7, nome: "Analista", funcao: "Relatório semanal: inscritos por origem, alcance e o que ajustar", ferramenta: "Claude + Supabase", aprovacao: "Informativo" },
];

export type AgenteStatus = "ativo" | "parado" | "aguardando";

/** Ativo: entregou nos últimos 7 dias. Parado: já entregou, mas não nesta semana. Aguardando: nunca entregou. */
export function statusAgente(ultimaEntrega: string | null, now = Date.now()): AgenteStatus {
  if (!ultimaEntrega) return "aguardando";
  return now - Date.parse(ultimaEntrega) <= 7 * 24 * 60 * 60 * 1000 ? "ativo" : "parado";
}

type Item = { agente: string; status: string; created_at: string; publicado_em?: string | null; agendado_para?: string | null };
type Alvo = { updated_at: string };
type Origem = { email_etapa: number; created_at: string };

const latest = (dates: Array<string | null | undefined>) =>
  dates.filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;

/** Última entrega e contagem de cada agente, a partir dos dados do painel. */
export function resumoAgentes(itens: Item[], alvos: Alvo[], origem: Origem[]) {
  const doAgente = (id: string) => itens.filter((i) => i.agente === id);
  return AGENTES.map((a) => {
    let entregas = doAgente(a.id).length;
    let ultima = latest(doAgente(a.id).map((i) => i.created_at));
    if (a.id === "publicador") {
      const feitos = itens.filter((i) => i.status === "agendado" || i.status === "publicado");
      entregas = feitos.length;
      ultima = latest(feitos.map((i) => i.publicado_em ?? i.agendado_para ?? i.created_at));
    }
    if (a.id === "nutricao") {
      const comEmail = origem.filter((o) => o.email_etapa > 0);
      entregas = comEmail.reduce((n, o) => n + o.email_etapa, 0);
      ultima = latest(comEmail.map((o) => o.created_at));
    }
    if (a.id === "prospector") {
      entregas += alvos.length;
      ultima = latest([ultima, ...alvos.map((x) => x.updated_at)]);
    }
    return { ...a, entregas, ultima, status: statusAgente(ultima) };
  });
}
