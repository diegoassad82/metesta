export function BrandMark({
  size = 40,
  withWordmark = true,
  compact = false,
}: {
  size?: number;
  withWordmark?: boolean;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-3 min-w-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="14" fill="#ECFDF5" />
        <path
          fill="#F59E0B"
          d="M16.5 11l.9 1.9 2.1.3-1.52 1.48.36 2.1L16.5 15.7l-1.84.98.36-2.1L13.5 13.1l2.1-.3L16.5 11z"
        />
        <path
          fill="#F59E0B"
          d="M32 6.2l1.22 2.62 2.9.42-2.1 2.04.5 2.88L32 12.76l-2.52 1.4.5-2.88-2.1-2.04 2.9-.42L32 6.2z"
        />
        <path
          fill="#F59E0B"
          d="M47.5 11l.9 1.9 2.1.3-1.52 1.48.36 2.1L47.5 15.7l-1.84.98.36-2.1-1.52-1.48 2.1-.3L47.5 11z"
        />
        <circle cx="32" cy="27.2" r="5.6" fill="#059669" />
        <path
          d="M32 33.4c0 0-2.4 5.2-6.2 8.2"
          stroke="#059669"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <path
          d="M32 33.4c0 0 2.4 5.2 6.2 8.2"
          stroke="#059669"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <path
          d="M18 24.5c4.6-1.2 9.6 1.4 14 8.2"
          stroke="#059669"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <path
          d="M46 24.5c-4.6-1.2-9.6 1.4-14 8.2"
          stroke="#059669"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <circle cx="17.2" cy="23.4" r="1.7" fill="#059669" />
        <circle cx="46.8" cy="23.4" r="1.7" fill="#059669" />
        <path d="M32 41.4v2.4" stroke="#059669" strokeWidth="3.1" strokeLinecap="round" />
        <path d="M32 43.6L24.8 57" stroke="#059669" strokeWidth="3.1" strokeLinecap="round" />
        <path d="M32 43.6L39.2 57" stroke="#059669" strokeWidth="3.1" strokeLinecap="round" />
      </svg>
      {withWordmark && (
        <span className="min-w-0">
          <span className="block font-display text-lg sm:text-xl font-extrabold tracking-tight leading-none text-ink">
            metesta
          </span>
          {!compact && (
            <span className="hidden sm:block text-[11px] text-ink/55 font-medium leading-tight mt-0.5">
              Aqui você faz o seu talento brilhar.
            </span>
          )}
        </span>
      )}
    </span>
  );
}
