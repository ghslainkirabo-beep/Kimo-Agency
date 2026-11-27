import { ImageResponse } from "next/og";

export const alt = "KIMO Travel Agency — Study, work, visit and travel from Rwanda";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#F8F6EE", color: "#1D1D1F", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 72, height: 72, borderRadius: 20, background: "#2E3A2F", display: "flex", alignItems: "flex-start", justifyContent: "flex-end", padding: 12 }}>
            <div style={{ width: 24, height: 24, borderRadius: 12, background: "#C96F4F" }} />
          </div>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>KIMO Travel Agency</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 86, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>Your world,</div>
          <div style={{ fontSize: 86, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02, color: "#C96F4F" }}>planned in Kigali.</div>
        </div>
        <div style={{ display: "flex", gap: 28, fontSize: 30, color: "#4F6142" }}>
          <span>Study</span><span>·</span><span>Work</span><span>·</span><span>Visas</span><span>·</span><span>Travel</span><span>·</span><span>Rwanda safaris</span>
        </div>
      </div>
    ),
    size,
  );
}
