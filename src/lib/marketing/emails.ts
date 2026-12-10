import { siteUrl } from "@/lib/notify/email";

/** Textos da sequência da Lista VIP. Diego aprova estes textos antes do merge. */
export function vipEmail(etapa: number, p: { nome?: string | null; codigo: string }) {
  const nome = p.nome?.trim().split(/\s+/)[0] || "";
  const oi = nome ? `Oi, ${nome}!` : "Oi!";
  const convite = `${siteUrl()}/?ref=${p.codigo}&utm_source=indicacao`;
  const sair = `${siteUrl()}/api/lista-vip/descadastrar?c=${p.codigo}`;
  const rodape = `\n\n—\nMe Testa · O palco de quem sabe fazer.\nNão quer mais receber? ${sair}`;

  switch (etapa) {
    case 0:
      return {
        subject: "Você está na Lista VIP do Me Testa",
        text:
          `${oi}\n\nSeu lugar na Lista VIP está garantido. O Me Testa abre em 01/01/2027: uma comunidade brasileira que prova, na prática, que talento humano é insubstituível.\n\n` +
          `Lá você mostra o que sabe fazer entregando um serviço real, recebe TestaCoins por isso e usa esses TestaCoins para receber o serviço de outro membro. Troca justa, com entrega de verdade.\n\n` +
          `Quer chegar com sua turma? Este é o seu link de convite:\n${convite}` +
          rodape,
      };
    case 1:
      return {
        subject: "Como funciona uma troca no Me Testa",
        text:
          `${oi}\n\nEm três passos:\n\n1. Você publica o que sabe fazer (design, aula, revisão, conserto, consultoria…).\n2. Outro membro pede, você entrega e recebe TestaCoins.\n3. Com os TestaCoins você recebe o serviço que precisa de outra pessoa da comunidade.\n\n` +
          `Cada entrega fica no seu perfil como prova do seu trabalho. Na era da IA, mostrar o que você faz na prática vale mais do que qualquer currículo.\n\n` +
          `Para manter a comunidade segura, toda conta é verificada antes da primeira troca.` +
          rodape,
      };
    case 2:
      return {
        subject: "Traga quem sabe fazer",
        text:
          `${oi}\n\nUma comunidade de troca fica melhor quanto mais talentos diferentes ela tem. Conhece alguém que manda bem no que faz?\n\n` +
          `Mande o seu link de convite:\n${convite}\n\n` +
          `Acompanhe a contagem regressiva no Instagram, no TikTok e no LinkedIn do Me Testa.` +
          rodape,
      };
    default:
      return {
        subject: "O Me Testa abriu. Seu palco está pronto",
        text:
          `${oi}\n\nChegou o dia. O Me Testa está no ar.\n\nCrie sua conta, complete a verificação e publique o que você sabe fazer:\n${siteUrl()}/entrar\n\n` +
          `Obrigado por estar com a gente desde a Lista VIP.` +
          rodape,
      };
  }
}
