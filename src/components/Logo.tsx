/** The KIMO mark: a K whose arm is a flight (blue swoosh) landing on the Destination Dot. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="22 0 72 86" aria-hidden="true" className="text-[var(--primary)] [[data-theme=dark]_&]:text-[#FAF3E0]">
      <path d="M33 27V75" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
      <path d="M38.5 55.5L66 75" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
      <path d="M38.5 51.5 C 55 49, 69 35, 79.5 13.5 C 77 36, 63 57, 40.5 62.2 A 5.5 5.5 0 0 1 38.5 51.5 Z" fill="#007AFF" />
      <circle cx="84" cy="6.8" r="5.3" fill="#007AFF" />
    </svg>
  );
}

import { Wordmark } from "./Wordmark";

export function Logo({ badge = false }: { badge?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      {badge ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/brand-icon-96.webp" srcSet="/brand-icon-96.webp 1x, /brand-icon-192.webp 2x" width={36} height={36} alt="" className="block shrink-0 drop-shadow-[0_3px_8px_rgba(5,22,54,.22)]" decoding="async" />
      ) : (
        <LogoMark />
      )}
      <span className="leading-none">
        <span className="block text-[17px] font-bold tracking-[-0.02em]">KIMO</span>
        <Wordmark className="text-[9.5px] font-semibold tracking-[0.24em] text-ink-2" />
      </span>
    </span>
  );
}

/** The KIMO badge (rounded-square app-icon style), used in the nav and footer. */
export function BadgeLogo({ size = 48 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={size > 64 ? "/brand-badge-256.webp" : "/brand-badge-128.webp"}
      width={size}
      height={size}
      alt="KIMO Traveling Agency"
      className="block shrink-0 drop-shadow-[0_4px_10px_rgba(5,22,54,.25)]"
      decoding="async"
    />
  );
}
