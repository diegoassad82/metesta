import { AUTO_RELEASE_DAYS, VERIFICATION_SLA_HOURS } from "@/lib/lifecycle";
import { siteUrl } from "@/lib/notify/email";

export { AUTO_RELEASE_DAYS, VERIFICATION_SLA_HOURS };

export type Template = { subject: string; text: string };


const sign = "\n\n— Equipe Me Testa";

function hello(name?: string | null) {
  const first = (name || "").trim().split(/\s+/)[0];
  return first ? `Olá, ${first}!` : "Olá!";
}

export function verificationReceived(name?: string | null): Template {
  return {
    subject: "Recebemos seus documentos",
    text: `${hello(name)}\n\nSeus documentos chegaram e estão na fila da moderação. Nosso prazo é de até ${VERIFICATION_SLA_HOURS} horas.\n\nEnquanto isso, você já pode preparar sua primeira oferta: ela fica salva e é publicada automaticamente quando a verificação for aprovada.\n\n${siteUrl()}/publicar${sign}`,
  };
}

export function verificationDecided(
  name: string | null | undefined,
  status: "verificado" | "rejeitado",
  reason?: string | null
): Template {
  if (status === "verificado") {
    return {
      subject: "Perfil verificado: você já pode trocar",
      text: `${hello(name)}\n\nSua identidade foi verificada. Seus rascunhos foram publicados e você já pode propor trocas.\n\nVeja seus matches: ${siteUrl()}/explorar${sign}`,
    };
  }
  return {
    subject: "Precisamos de um novo envio dos seus documentos",
    text: `${hello(name)}\n\nNão conseguimos aprovar sua verificação.\nMotivo: ${reason?.trim() || "não informado"}\n\nVocê pode reenviar quantas vezes precisar, sem custo: ${siteUrl()}/conta${sign}`,
  };
}

export type ConnectionEvent =
  | "proposta"
  | "aceita"
  | "recusada"
  | "cancelada"
  | "confirmacao"
  | "concluida"
  | "contestada"
  | "contestacao_resolvida";

export function connectionEmail(
  event: ConnectionEvent,
  input: { name?: string | null; otherName?: string | null; title: string; outcome?: string | null }
): Template {
  const link = `${siteUrl()}/conexoes`;
  const other = input.otherName?.trim() || "A outra pessoa";
  const t = `"${input.title}"`;
  const bodies: Record<ConnectionEvent, Template> = {
    proposta: { subject: `Nova proposta: ${input.title}`, text: `${other} quer trocar com você em ${t}. Responda em Minhas Conexões.` },
    aceita: { subject: `Proposta aceita: ${input.title}`, text: `${other} aceitou a troca ${t}. O contato de vocês já aparece em Minhas Conexões.` },
    recusada: { subject: `Proposta recusada: ${input.title}`, text: `${other} recusou a proposta em ${t}. Seus Testacoins não foram movimentados.` },
    cancelada: { subject: `Troca cancelada: ${input.title}`, text: `A troca ${t} foi cancelada. Se havia Testacoins reservados, eles voltaram para o saldo disponível.` },
    confirmacao: {
      subject: `Confirme a entrega: ${input.title}`,
      text: `${other} confirmou a entrega de ${t}. Confirme também, ou conteste se algo não saiu como combinado. Sem resposta em ${AUTO_RELEASE_DAYS} dias, a troca é concluída automaticamente.`,
    },
    concluida: { subject: `Troca concluída: ${input.title}`, text: `A troca ${t} foi concluída e os Testacoins liquidados. Avalie a troca e compartilhe sua Prova de Execução.` },
    contestada: { subject: `Contestação aberta: ${input.title}`, text: `${other} abriu uma contestação em ${t}. Os Testacoins ficam reservados até a moderação decidir.` },
    contestacao_resolvida: {
      subject: `Contestação decidida: ${input.title}`,
      text: `A moderação decidiu a contestação de ${t}: ${input.outcome === "concluir" ? "a troca foi concluída e os Testacoins liquidados" : "a troca foi cancelada e os Testacoins devolvidos"}.`,
    },
  };
  const b = bodies[event];
  return { subject: b.subject, text: `${hello(input.name)}\n\n${b.text}\n\n${link}${sign}` };
}

/** Evento a notificar a partir do estado atual da conexão (não confia no cliente). */
export function connectionEventFromRow(c: {
  status: string;
  requester_confirmed_at?: string | null;
  owner_confirmed_at?: string | null;
  disputed_at?: string | null;
  dispute_resolved_at?: string | null;
}): ConnectionEvent | null {
  if (c.dispute_resolved_at) return "contestacao_resolvida";
  if (c.status === "aceita" && c.disputed_at) return "contestada";
  if (c.status === "aceita" && (c.requester_confirmed_at || c.owner_confirmed_at)) return "confirmacao";
  if (c.status === "pendente") return "proposta";
  if (c.status === "aceita") return "aceita";
  if (c.status === "recusada") return "recusada";
  if (c.status === "cancelada") return "cancelada";
  if (c.status === "concluida") return "concluida";
  return null;
}

export function postExpiringEmail(name: string | null | undefined, title: string, expiresAt: string): Template {
  const when = new Date(expiresAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return {
    subject: `Seu anúncio expira em breve: ${title}`,
    text: `${hello(name)}\n\nSeu anúncio "${title}" sai da vitrine em ${when}. Renove com 1 clique para continuar recebendo propostas:\n\n${siteUrl()}/conta#meus-anuncios${sign}`,
  };
}

export function verificationOverdueEmail(count: number): Template {
  return {
    subject: `${count} verificação(ões) passaram de ${VERIFICATION_SLA_HOURS}h`,
    text: `Há ${count} pedido(s) de verificação esperando há mais de ${VERIFICATION_SLA_HOURS} horas.\n\n${siteUrl()}/admin${sign}`,
  };
}
