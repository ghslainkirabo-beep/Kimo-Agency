/** Original landscape art for a tour cover (no stock photos). */
export function TourArt({ colors, seed = 0, className = "" }: { colors: [string, string]; seed?: number; className?: string }) {
  const [a, b] = colors;
  const s = seed % 5;
  return (
    <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`sky${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8F6EE" /><stop offset="1" stopColor={a} />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#sky${seed})`} />
      <circle cx={300 - s * 40} cy={70 + s * 6} r="26" fill="#C96F4F" opacity=".9" />
      <path d={`M0 ${150 - s * 6} Q100 ${90 + s * 10} 200 ${140} T400 ${120 - s * 5} V220 H0Z`} fill={a} opacity=".9" />
      <path d={`M0 ${175} Q120 ${145 + s * 4} 230 ${170} T400 ${160} V220 H0Z`} fill={b} />
      <path d="M0 200 Q140 186 260 198 T400 194 V220 H0Z" fill="#1D1D1F" opacity=".25" />
    </svg>
  );
}
