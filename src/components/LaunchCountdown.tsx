"use client";

import { useEffect, useState } from "react";

export const LAUNCH_AT = new Date("2027-01-01T00:00:00-03:00");

export function daysUntilLaunch(now: Date) {
  return Math.max(0, Math.ceil((LAUNCH_AT.getTime() - now.getTime()) / 86_400_000));
}

export function launchMessage(days: number) {
  if (days <= 0) return "O palco abriu. Bora provar!";
  if (days === 1) return "Amanhã o palco é seu.";
  if (days === 7) return "Uma semana. Ensaia aí que o palco abre dia 1º.";
  return `Faltam ${days} dias para o palco abrir`;
}

/** Calculado só no cliente para não divergir da renderização do servidor. */
export function LaunchCountdown() {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setDays(daysUntilLaunch(new Date()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (days === null) return <div className="h-[56px] w-[220px]" aria-hidden />;

  return (
    <div className="inline-flex min-h-[52px] items-center gap-3 rounded-2xl bg-white/10 px-4 py-1.5" role="status">
      {days > 0 ? (
        <span className="font-display text-4xl font-extrabold tabular-nums text-amber-400" aria-hidden>
          {days}
        </span>
      ) : null}
      <span className="text-sm font-bold leading-tight text-emerald-50">{launchMessage(days)}</span>
    </div>
  );
}
