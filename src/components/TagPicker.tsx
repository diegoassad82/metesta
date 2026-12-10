"use client";

import { SmartAutocomplete } from "@/components/SmartAutocomplete";

/** Tags dinâmicas via autocomplete (semente + aprendizado local). */
export function TagPicker({
  tags,
  onChange,
  corpus = [],
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  corpus?: string[];
}) {
  return (
    <SmartAutocomplete
      values={tags}
      onChange={onChange}
      corpus={corpus}
      label="Tags e áreas"
      placeholder="Busque ou crie uma tag"
      hint="A plataforma sugere tags pelo uso real. Ex.: 'Faço edição de vídeo curto' → tags como Design ou Copy. Você sempre pode criar, editar e remover."
    />
  );
}
