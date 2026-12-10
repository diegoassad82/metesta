import type { Metadata } from "next";
import localFont from "next/font/local";
import { DemoBanner } from "@/components/DemoBanner";
import { MobileNav } from "@/components/MobileNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { TermsGate } from "@/components/TermsGate";
import { Providers } from "@/app/providers";
import "./globals.css";

/** Fontes locais (Fraunces + Plus Jakarta Sans) — evita falha de build no next/font/google. */
const body = localFont({
  src: [
    { path: "../fonts/jakarta-400.ttf", weight: "400", style: "normal" },
    { path: "../fonts/jakarta-500.ttf", weight: "500", style: "normal" },
    { path: "../fonts/jakarta-600.ttf", weight: "600", style: "normal" },
    { path: "../fonts/jakarta-700.ttf", weight: "700", style: "normal" },
    { path: "../fonts/jakarta-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

const display = localFont({
  src: [
    { path: "../fonts/fraunces-600.ttf", weight: "600", style: "normal" },
    { path: "../fonts/fraunces-700.ttf", weight: "700", style: "normal" },
    { path: "../fonts/fraunces-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.metesta.com.br"),
  title: {
    default: "metesta — O palco de quem sabe fazer.",
    template: "%s · metesta",
  },
  description:
    "O palco de quem sabe fazer. Cadastre o que você oferece ou procura, encontre matches e troque demonstrações voluntárias com avaliações verificadas.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body className={`${body.variable} ${display.variable} antialiased`}>
        <Providers>
          <DemoBanner />
          <SiteHeader />
          <main className="min-h-[70vh] min-w-0 pb-20 lg:pb-0">{children}</main>
          <SiteFooter />
          <MobileNav />
          <TermsGate />
        </Providers>
      </body>
    </html>
  );
}
