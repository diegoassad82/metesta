export function TestacoinsBadge({
  amount,
  size = "md",
  label,
}: {
  amount: number;
  size?: "sm" | "md";
  label?: string;
}) {
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 font-bold text-amber-900 ${pad}`}
      title="Testacoins — crédito interno de troca comunitária"
    >
      <span aria-hidden className="text-amber-600">
        ◆
      </span>
      {label ? `${label} ` : null}
      {amount} TC
    </span>
  );
}
