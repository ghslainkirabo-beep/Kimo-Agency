import { Wordmark } from "./Wordmark";

/** The KIMO logo: globe, plane and the KIMO AGENCY name in a circle. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${size > 64 ? "/brand-badge-256.webp" : "/brand-badge-128.webp"}?v=2`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className="block shrink-0 rounded-full"
      decoding="async"
    />
  );
}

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

/** The KIMO badge (app-icon style), used in the nav, footer and staff workspace. */
export function BadgeLogo({ size = 48 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${size > 64 ? "/brand-badge-256.webp" : "/brand-badge-128.webp"}?v=2`}
      width={size}
      height={size}
      alt="KIMO Traveling Agency"
      className="block shrink-0 rounded-full drop-shadow-[0_4px_10px_rgba(5,22,54,.25)]"
      decoding="async"
    />
  );
}

/** The KIMO badge mark, used in the header and footer. */
export function BadgeMark({ size = 38 }: { size?: number }) {
  return <BadgeLogo size={size} />;
}
