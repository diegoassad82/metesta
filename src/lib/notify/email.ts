/** E-mail transacional via Resend (plano grátis). Sem RESEND_API_KEY, só registra no log. */
export type EmailMessage = { to: string; subject: string; text: string };
export type EmailResult = { ok: true } | { ok: false; skipped?: boolean; error: string };

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.metesta.com.br").replace(/\/+$/, "");
}

export async function sendEmail(msg: EmailMessage): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    console.info("[email] RESEND_API_KEY ausente; e-mail não enviado:", msg.subject);
    return { ok: false, skipped: true, error: "e-mail desativado" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.METESTA_EMAIL_FROM || "Me Testa <nao-responda@metesta.com.br>",
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        ...(process.env.METESTA_EMAIL_REPLY_TO?.trim() ? { reply_to: process.env.METESTA_EMAIL_REPLY_TO.trim() } : {}),
      }),
    });
    if (!res.ok) {
      const error = `${res.status} ${(await res.text()).slice(0, 200)}`;
      console.error("[email] falha no envio", error);
      return { ok: false, error };
    }
    return { ok: true };
  } catch (e) {
    const error = e instanceof Error ? e.message : "falha de rede";
    console.error("[email] falha no envio", error);
    return { ok: false, error };
  }
}
