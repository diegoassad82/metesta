export function BrandMark({
  size = 40,
  withWordmark = true,
  compact = false,
}: {
  size?: number;
  withWordmark?: boolean;
  compact?: boolean;
}) {
  /* Abaixo de 33px usa a versão simplificada (sem estrela, traço mais grosso). */
  const small = size <= 32;
  return (
    <span className="inline-flex items-center gap-3 min-w-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="512" height="512" rx="112" fill="#ECFDF5" />
        <path d={small ? "M226 40h60l124 392H102z" : "M226 92h60l124 340H102z"} fill={small ? "#FBBF24" : "#FDE68A"} />
        <ellipse cx="256" cy="432" rx="160" ry="34" fill="#F59E0B" />
        <g stroke="#047857" strokeWidth={small ? 56 : 42} strokeLinecap="round" strokeLinejoin="round">
          <path d="M128 124l94 116q34 22 68 0l94-116M256 256v66M200 418l56-96 56 96" />
        </g>
        <circle cx="256" cy="186" r={small ? 40 : 36} fill="#047857" />
        {!small && (
          <path d="M256 18l14 29 32 5-23 22 5 32-28-15-28 15 5-32-23-22 32-5z" fill="#F59E0B" />
        )}
      </svg>
      {withWordmark && (
        <span className="min-w-0">
          <span className="block font-display text-lg sm:text-xl font-extrabold tracking-tight leading-none text-ink">
            metesta
          </span>
          {!compact && (
            <span className="hidden sm:block text-[11px] text-ink/55 font-medium leading-tight mt-0.5">
              O palco de quem sabe fazer.
            </span>
          )}
        </span>
      )}
    </span>
  );
}
