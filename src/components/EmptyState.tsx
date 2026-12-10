import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
  tone = "empty",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: "empty" | "loading" | "error";
}) {
  const border =
    tone === "error"
      ? "border-red-200 bg-red-50/80"
      : tone === "loading"
        ? "border-ink/10 bg-white/80"
        : "border-ink/10 bg-white/80";

  return (
    <div
      className={`rounded-2xl border ${border} px-4 py-10 sm:px-6 text-center max-w-lg mx-auto`}
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      {tone === "loading" ? (
        <div
          className="mx-auto mb-3 h-8 w-8 animate-pulse rounded-full bg-emerald-100"
          aria-hidden
        />
      ) : null}
      <h2 className="font-display text-lg font-bold text-ink break-words">{title}</h2>
      {description ? (
        <p className="mt-2 text-sm text-ink/60 leading-relaxed break-words">{description}</p>
      ) : null}
      {action ? <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}
