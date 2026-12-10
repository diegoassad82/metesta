"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FieldHint } from "@/components/FieldHint";
import { fetchTagSuggestions } from "@/lib/ai/client";
import {
  MAX_TAGS_PER_POST,
  moderateTag,
  normalizeTagList,
  upsertTagUsage,
} from "@/lib/tags/catalog";

type Suggestion = { label: string; score: number; moderated: boolean };

export function SmartAutocomplete({
  values,
  onChange,
  label = "Tags e áreas",
  placeholder = "Digite para buscar ou criar",
  hint = "Sugestões aprendem com o uso. Ex.: 'Validação de Ideias', 'Planilhas', 'Agentes de IA'.",
  corpus = [],
  maxItems = MAX_TAGS_PER_POST,
  inputId,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  label?: string;
  placeholder?: string;
  hint?: string;
  corpus?: string[];
  maxItems?: number;
  inputId?: string;
}) {
  const autoId = useId();
  const listboxId = `${autoId}-listbox`;
  const hintId = `${autoId}-hint`;
  const fieldId = inputId || `${autoId}-input`;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [suggestionsQuery, setSuggestionsQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const rootRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const corpusKey = corpus.join("\u0001");

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      setStatus("loading");
      const corpusSnapshot = corpusKey ? corpusKey.split("\u0001") : [];
      void fetchTagSuggestions({ query, corpus: corpusSnapshot, signal: ac.signal })
        .then((items) => {
          if (ac.signal.aborted) return;
          const filtered = items.filter(
            (i) => !values.some((v) => v.toLowerCase() === i.label.toLowerCase())
          );
          setSuggestions(filtered);
          setSuggestionsQuery(query);
          setActive(0);
          setStatus("idle");
        })
        .catch(() => {
          if (ac.signal.aborted) return;
          setStatus("error");
          setSuggestions([]);
        });
    }, 220);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, [query, corpusKey, values]);

  function add(label: string) {
    const mod = moderateTag(label);
    if (!mod.ok) return;
    const next = normalizeTagList([...values, mod.label]).slice(0, maxItems);
    if (next.length === values.length && values.includes(mod.label)) return;
    upsertTagUsage(mod.label, 1);
    onChange(next);
    setQuery("");
    setOpen(false);
  }

  function remove(label: string) {
    onChange(values.filter((v) => v !== label));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(suggestions.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      // Sugestões calculadas para um texto anterior (debounce) não podem sobrescrever o digitado.
      const fresh = suggestionsQuery === query;
      if (open && fresh && suggestions[active]) add(suggestions[active].label);
      else if (query.trim()) add(query.trim());
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && !query && values.length) {
      remove(values[values.length - 1]);
    }
  }

  const canCreate =
    query.trim().length >= 2 &&
    !suggestions.some((s) => s.label.toLowerCase() === query.trim().toLowerCase()) &&
    values.length < maxItems;

  return (
    <div ref={rootRef} className="min-w-0">
      <label className="label" htmlFor={fieldId}>
        {label}
      </label>
      <div className="rounded-xl border border-ink/15 bg-white px-2.5 py-2 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/30">
        <div className="flex flex-wrap gap-1.5 mb-1.5">
          {values.map((tag) => (
            <span
              key={tag}
              className="inline-flex max-w-full items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[12px] font-semibold text-emerald-900"
            >
              <span className="truncate">#{tag}</span>
              <button
                type="button"
                className="touch-target shrink-0 rounded-md px-1 text-emerald-800 hover:bg-emerald-100"
                aria-label={`Remover ${tag}`}
                onClick={() => remove(tag)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <input
          id={fieldId}
          className="field-bare w-full min-w-0 bg-transparent text-base outline-none placeholder:text-ink/40"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-describedby={hintId}
          aria-activedescendant={open && suggestions[active] ? `${listboxId}-opt-${active}` : undefined}
          placeholder={values.length >= maxItems ? `Limite de ${maxItems} tags` : placeholder}
          value={query}
          disabled={values.length >= maxItems}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
      </div>
      <FieldHint id={hintId}>{hint}</FieldHint>
      {status === "error" ? (
        <p className="mt-1 text-[11px] text-amber-800">Sugestões locais (rede indisponível).</p>
      ) : null}

      {open && (suggestions.length > 0 || canCreate || status === "loading") ? (
        <ul
          id={listboxId}
          role="listbox"
          className="mt-2 max-h-56 overflow-auto rounded-xl border border-ink/10 bg-white shadow-lg"
        >
          {status === "loading" && !suggestions.length ? (
            <li className="px-3 py-2.5 text-sm text-ink/50">Buscando sugestões…</li>
          ) : null}
          {suggestions.map((s, i) => (
            <li
              key={s.label}
              id={`${listboxId}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`cursor-pointer px-3 py-2.5 text-sm break-words ${
                i === active ? "bg-emerald-50 text-emerald-950" : "text-ink/80"
              }`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                add(s.label);
              }}
            >
              #{s.label}
              {!s.moderated ? (
                <span className="ml-2 text-[10px] font-bold uppercase text-amber-700">nova</span>
              ) : null}
            </li>
          ))}
          {canCreate ? (
            <li
              role="option"
              aria-selected={false}
              className="cursor-pointer border-t border-ink/5 px-3 py-2.5 text-sm font-semibold text-emerald-800 break-words"
              onMouseDown={(e) => {
                e.preventDefault();
                add(query.trim());
              }}
            >
              Criar “{query.trim()}”
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
