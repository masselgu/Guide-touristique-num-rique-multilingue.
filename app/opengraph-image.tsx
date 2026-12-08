import { ImageResponse } from "next/og"

export const alt = "Maroc Guide — Discover Morocco your way"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", background: "#f7f1e8", color: "#1f2937", padding: 80, borderLeft: "20px solid #c4572b" }}>
      <div style={{ fontSize: 30, letterSpacing: 8, color: "#c4572b" }}>A TRAVEL JOURNAL</div>
      <div style={{ fontSize: 86, fontWeight: 700, marginTop: 30 }}>Maroc Guide</div>
      <div style={{ fontSize: 38, marginTop: 20 }}>Discover Morocco, your way.</div>
      <div style={{ fontSize: 26, marginTop: 44, color: "#64706b" }}>Cities · Heritage · Food · Local tips</div>
    </div>,
    size,
  )
}
