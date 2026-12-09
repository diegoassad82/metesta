"use client";

import { SUGGESTED_TAGS } from "@/lib/constants";

export function TagPicker({
  tags,
  onChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  function toggle(tag: string) {
    if (tags.includes(tag)) onChange(tags.filter((t) => t !== tag));
    else onChange([...tags, tag]);
  }

  return (
    <div>
      <p className="label">Tags sugeridas (clique para adicionar)</p>
      <div className="flex flex-wrap gap-2 mb-3">
        {SUGGESTED_TAGS.map((tag) => {
          const on = tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggle(tag)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition ${
                on
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-ink/15 bg-white text-ink/70 hover:border-emerald-300"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <input
        className="field"
        value={tags.join(", ")}
        onChange={(e) =>
          onChange(
            e.target.value
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          )
        }
        placeholder="Ou digite tags livres, separadas por vírgula"
      />
    </div>
  );
}
