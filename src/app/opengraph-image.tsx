import { ImageResponse } from "next/og";

export const alt = "SOLET — AI Decision Assistant";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#050608",
          backgroundImage:
            "radial-gradient(circle at 80% 20%, rgba(0, 229, 255, 0.16), transparent 55%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
          border: "2px solid #1E293B",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              border: "2px solid #00E5FF",
              background: "rgba(0, 229, 255, 0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#00E5FF",
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            S
          </div>
          <span
            style={{
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "0.14em",
            }}
          >
            SOLET
          </span>
          <span
            style={{
              marginLeft: 12,
              fontSize: 14,
              letterSpacing: "0.12em",
              color: "#00E5FF",
              border: "1px solid rgba(0, 229, 255, 0.35)",
              padding: "4px 12px",
            }}
          >
            AI DECISION ASSISTANT
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              gap: 20,
              flexWrap: "wrap",
              fontSize: 74,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
            }}
          >
            <span>REASON BEYOND</span>
            <span style={{ color: "#00E5FF" }}>INTUITION.</span>
          </div>
          <div
            style={{
              fontSize: 26,
              color: "#CBD5E1",
              maxWidth: 920,
              lineHeight: 1.4,
            }}
          >
            Compare tough choices, score trade-offs across 5 structured
            frameworks, and see the best case against your pick before you act.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 18,
            color: "#94A3B8",
            borderTop: "1px solid #1E293B",
            paddingTop: 22,
          }}
        >
          <span>No sign-up required · Export to Markdown or JSON</span>
          <span style={{ color: "#00E5FF" }}>soletai.netlify.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
