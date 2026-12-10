/**
 * As 5 telas do protótipo Me Testa — navegação principal do MVP.
 */
export const APP_SCREENS = [
  {
    id: "vitrine",
    href: "/",
    label: "Vitrine",
    shortLabel: "Vitrine",
    description: "Landing, visão geral e Lista VIP",
  },
  {
    id: "explorar",
    href: "/explorar",
    label: "Explorar",
    shortLabel: "Explorar",
    description: "Feed, filtros e Matches Inteligentes",
  },
  {
    id: "publicar",
    href: "/publicar",
    label: "+ Publicar",
    shortLabel: "Publicar",
    description: "Oferecer ou procurar / validar",
  },
  {
    id: "trocas",
    href: "/trocas",
    label: "Trocas",
    shortLabel: "Trocas",
    description: "Minhas trocas: para responder, enviadas, andamento e concluídas",
  },
  {
    id: "carteira",
    href: "/carteira",
    label: "Perfil & Carteira",
    shortLabel: "Carteira",
    description: "Perfil, reputação, saldo e extrato de Testacoins",
  },
] as const;

export type AppScreenId = (typeof APP_SCREENS)[number]["id"];

export function isScreenActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
