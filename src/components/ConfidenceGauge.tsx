"use client";

import { motion, useReducedMotion } from "framer-motion";

interface ConfidenceGaugeProps {
  value: number;
  verdictLabel?: string;
  compact?: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Precision 240-degree confidence arc gauge with strict viewBox padding,
 * smooth stroke-dashoffset animation, and zero text overlap across viewports.
 */
export function ConfidenceGauge({
  value,
  verdictLabel,
  compact = false,
}: ConfidenceGaugeProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));

  const w = compact ? 196 : 216;
  const h = compact ? 156 : 170;
  const cx = w / 2;
  const cy = compact ? 88 : 96;
  const r = compact ? 58 : 66;

  // 240-degree sweep: from 150 deg (bottom-left) clockwise to 390 deg (bottom-right)
  const startAngle = 150;
  const sweepAngle = 240;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const polar = (radius: number, deg: number) => ({
    x: round2(cx + radius * Math.cos(toRad(deg))),
    y: round2(cy + radius * Math.sin(toRad(deg))),
  });

  const startPt = polar(r, startAngle);
  const endPt = polar(r, startAngle + sweepAngle);
  const arcPath = `M ${startPt.x} ${startPt.y} A ${r} ${r} 0 1 1 ${endPt.x} ${endPt.y}`;

  // Exact arc length for smooth stroke-dashoffset animation
  const arcLength = round2((2 * Math.PI * r * sweepAngle) / 360);
  const targetOffset = round2(arcLength * (1 - clamped / 100));

  const zeroLabelPos = {
    x: round2(startPt.x - 2),
    y: round2(startPt.y + 18),
  };
  const hundredLabelPos = {
    x: round2(endPt.x + 2),
    y: round2(endPt.y + 18),
  };

  const confidenceBand =
    clamped >= 85
      ? "HIGH CONFIDENCE"
      : clamped >= 70
        ? "MODERATE CONFIDENCE"
        : "CLOSE CALL";

  const tone =
    clamped >= 85 ? "#00E676" : clamped >= 70 ? "#00E5FF" : "#F59E0B";

  return (
    <div className="confidence-gauge-card">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="gauge-svg"
        style={{ width: "100%", height: "auto", maxWidth: w }}
        role="img"
        aria-label={`Confidence score ${clamped.toFixed(1)} percent, ${confidenceBand}`}
      >
        <defs>
          <linearGradient id="soletArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor={tone} />
          </linearGradient>
        </defs>

        {/* Subtle inner reference ring */}
        <circle
          cx={cx}
          cy={cy}
          r={r - 13}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Background track */}
        <path
          d={arcPath}
          fill="none"
          stroke="#1E293B"
          strokeWidth={compact ? 8 : 9}
          strokeLinecap="round"
        />

        {/* Animated active arc using stroke-dashoffset */}
        <motion.path
          d={arcPath}
          fill="none"
          stroke="url(#soletArcGrad)"
          strokeWidth={compact ? 8 : 9}
          strokeLinecap="round"
          strokeDasharray={arcLength}
          initial={{
            strokeDashoffset: prefersReducedMotion ? targetOffset : arcLength,
          }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.45, ease: "easeOut" }
          }
        />

        {/* Clean 0 and 100 endpoint labels positioned strictly below arc ends */}
        <text
          x={zeroLabelPos.x}
          y={zeroLabelPos.y}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="10"
          fontFamily="var(--font-geist-mono), monospace"
        >
          0
        </text>
        <text
          x={hundredLabelPos.x}
          y={hundredLabelPos.y}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="10"
          fontFamily="var(--font-geist-mono), monospace"
        >
          100
        </text>

        {/* Centered numeric readout inside open bowl */}
        <text
          x={cx}
          y={cy - 12}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="9"
          fontWeight="600"
          fontFamily="var(--font-geist-mono), monospace"
          letterSpacing="1.4"
        >
          CONFIDENCE
        </text>
        <text
          x={cx}
          y={cy + 15}
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize={compact ? "24" : "27"}
          fontWeight="800"
          fontFamily="var(--font-geist-mono), monospace"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {clamped.toFixed(1)}%
        </text>
      </svg>

      {/* Placed cleanly beneath SVG with >= 12px clearance so text never collides */}
      <div className="gauge-caption">
        {verdictLabel && (
          <div className="gauge-verdict-pill mono">{verdictLabel}</div>
        )}
        <div className="gauge-band mono" style={{ color: tone }}>
          {confidenceBand}
        </div>
      </div>
    </div>
  );
}
