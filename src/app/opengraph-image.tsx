import { ImageResponse } from "next/og";

export const alt = "KIMO Travel Agency — Study, work, visit and travel from Rwanda";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#F5F5F7", color: "#1D1D1F", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="76" height="76" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#2D6A4F" /><g transform="translate(14 13) scale(0.82)"><path d="M33 27V75" stroke="#FAF3E0" strokeWidth="11" strokeLinecap="round" /><path d="M38.5 55.5L66 75" stroke="#FAF3E0" strokeWidth="11" strokeLinecap="round" /><path d="M38.5 51.5 C 55 49, 69 35, 79.5 13.5 C 77 36, 63 57, 40.5 62.2 A 5.5 5.5 0 0 1 38.5 51.5 Z" fill="#007AFF" /><circle cx="84" cy="6.8" r="5.3" fill="#007AFF" /></g></svg>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>KIMO Travel Agency</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 86, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>Your world,</div>
          <div style={{ fontSize: 86, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02, color: "#2D6A4F", display: "flex" }}>planned in Kigali<span style={{ color: "#007AFF" }}>.</span></div>
        </div>
        <div style={{ display: "flex", gap: 28, fontSize: 30, color: "#24583F" }}>
          <span>Study</span><span>·</span><span>Work</span><span>·</span><span>Visas</span><span>·</span><span>Travel</span><span>·</span><span>Rwanda safaris</span>
        </div>
      </div>
    ),
    size,
  );
}
