import type { ReactNode } from "react";

/** Hint discreto sob campo/seção — substitui cards de exemplos/atalhos. */
export function FieldHint({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <p id={id} className="field-hint mt-1.5 text-[12px] sm:text-[13px] leading-snug text-ink/55 break-words">
      {children}
    </p>
  );
}
