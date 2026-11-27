export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="var(--ink)" />
      <circle cx="26" cy="15" r="6.2" fill="var(--gold)" />
      <path d="M0 30c6-6 11-9 16-9s9 3 13 6 7 3 11 1v12H0z" fill="var(--teal)" />
      <path d="M0 34c5-3 10-5 15-5s8 2 12 4 8 2 13 0v7H0z" fill="var(--bg)" opacity=".92" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-none">
        <span className="block text-[17px] font-bold tracking-[-0.02em]">KIMO</span>
        <span className="block text-[9.5px] font-semibold tracking-[0.34em] text-ink-2">SAFARIS</span>
      </span>
    </span>
  );
}
