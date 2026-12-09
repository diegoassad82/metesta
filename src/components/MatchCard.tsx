import type { MatchResult } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import type { Post } from "@/lib/types";

export function MatchCard({
  match,
  onConnect,
}: {
  match: MatchResult;
  onConnect?: (post: Post) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="inline-flex items-center rounded-full bg-ink text-white text-xs font-bold px-2.5 py-1">
          Match {match.score}
        </span>
        <p className="text-xs text-ink/60">{match.reasons.slice(0, 2).join(" · ")}</p>
      </div>
      <PostCard post={match.post} onConnect={onConnect} />
      {match.reasons.length > 2 ? (
        <ul className="px-1 text-[11px] text-ink/50 space-y-0.5">
          {match.reasons.slice(2).map((r) => (
            <li key={r}>· {r}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
