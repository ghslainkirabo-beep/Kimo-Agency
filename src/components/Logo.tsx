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

import { useId } from "react";
import { Wordmark } from "./Wordmark";

export function Logo({ badge = false }: { badge?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      {badge ? <BadgeMark /> : <LogoMark />}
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

/** The KIMO badge mark drawn inline (no tile): gold globe + Africa with Rwanda dot, plane, blue suitcase. */
export function BadgeMark({ size = 38 }: { size?: number }) {
  // Unique gradient ids per mark, so several marks on one page never share an id.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gold = `km-gold-${uid}`, kase = `km-case-${uid}`;
  return (
    <svg width={size} height={size} viewBox="40 40 270 290" aria-hidden="true" className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFD976" /><stop offset=".5" stopColor="#E9A92B" /><stop offset="1" stopColor="#C98512" /></linearGradient>
        <linearGradient id={kase} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5AA2FF" /><stop offset=".55" stopColor="#2F7BEA" /><stop offset="1" stopColor="#1A5CC8" /></linearGradient>
      </defs>
      <path d="M150 300 A140 140 0 1 1 262 66" fill="none" stroke={`url(#${gold})`} strokeWidth="14" strokeLinecap="round" />
      <path d="M292 120 A140 140 0 0 1 282 250" fill="none" stroke={`url(#${gold})`} strokeWidth="14" strokeLinecap="round" />
      <g transform="translate(30 62) scale(.98)">
        <path d="M26.9 3.2 L37.9 4.6 L47.1 0.9 L63.7 0.0 L65.5 5.1 L64.4 8.5 L74.8 11.3 L85.1 15.4 L87.4 10.8 L97.7 12.4 L106.9 14.5 L114.5 13.6 L115.2 16.8 L119.6 22.3 L122.6 30.4 L125.8 37.3 L128.8 44.2 L132.2 49.9 L139.8 56.6 L142.6 61.4 L150.6 59.8 L158.0 58.4 L157.5 61.6 L154.1 69.5 L150.6 75.2 L146.0 81.0 L139.1 87.9 L132.9 92.5 L130.6 100.5 L131.1 108.6 L133.4 118.9 L131.1 124.7 L124.2 129.3 L120.7 136.2 L121.9 140.8 L115.7 145.4 L115.2 151.1 L110.4 156.9 L103.5 162.8 L97.7 163.8 L86.2 165.6 L82.6 164.2 L81.6 158.0 L78.2 151.3 L74.8 145.4 L73.4 137.3 L67.8 128.1 L67.4 122.4 L71.5 113.2 L70.6 105.1 L68.3 99.4 L63.2 92.5 L61.6 85.6 L62.3 77.5 L59.8 75.2 L55.2 75.7 L51.7 72.9 L47.1 70.8 L42.5 71.8 L35.6 74.5 L29.9 73.6 L23.0 75.4 L18.4 72.9 L13.8 69.5 L9.9 65.1 L5.8 60.7 L1.6 56.8 L0.0 51.8 L2.3 47.6 L3.0 40.7 L1.1 37.3 L3.9 30.8 L6.9 25.8 L10.3 22.1 L14.9 20.0 L17.7 17.0 L18.2 12.0 L20.7 9.0 L24.6 6.9Z M153.6 113.2 L156.2 121.2 L154.1 125.8 L150.6 136.2 L148.3 143.1 L143.8 144.2 L141.4 141.2 L140.1 135.0 L142.1 127.0 L141.4 123.3 L146.7 121.7 L150.2 116.8Z" fill={`url(#${gold})`} />
        <circle cx="109.2" cy="90.2" r="7" fill="#fff" stroke="#2F7BEA" strokeWidth="3" />
      </g>
      <g transform="translate(196 92) rotate(-32)" fill={`url(#${gold})`}>
        <path d="M-20 0 C-10 -9 70 -11 116 -8 C134 -7 146 -3 146 0 C146 3 134 7 116 8 C70 11 -10 9 -20 0 Z" />
        <path d="M40 -6 L18 -64 L36 -64 L82 -7 Z" /><path d="M40 6 L18 64 L36 64 L82 7 Z" />
        <path d="M-8 -3 L-22 -28 L-12 -28 L10 -4 Z" /><path d="M-8 3 L-22 28 L-12 28 L10 4 Z" />
      </g>
      <g transform="translate(110 168)">
        <path d="M52 0 h56 a14 14 0 0 1 14 14 v20 h-16 v-18 h-52 v18 h-16 v-20 a14 14 0 0 1 14 -14z" fill="#2A6FDB" />
        <rect x="0" y="30" width="160" height="134" rx="20" fill={`url(#${kase})`} />
        <rect x="0" y="30" width="160" height="60" rx="20" fill="#fff" opacity=".16" />
        <rect x="36" y="30" width="8" height="134" fill="#1A56BA" opacity=".5" />
        <rect x="116" y="30" width="8" height="134" fill="#1A56BA" opacity=".5" />
        <rect x="26" y="68" width="28" height="38" rx="6" fill="#0E3E92" />
      </g>
    </svg>
  );
}
