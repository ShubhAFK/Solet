"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface RadarAxisPoint {
  name: string;
  /** Primary / recommended series (Option B in comparative mode, or single score in studio mode). */
  value: number;
  /** Optional competing series (Option A in comparative mode). */
  compareValue?: number;
}

interface RadarChartProps {
  axes: readonly RadarAxisPoint[];
  optionALabel?: string;
  optionBLabel?: string;
  compact?: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Comparative polar SVG radar chart.
 * Uses exact polar-to-Cartesian math with rounded coordinates so SSR and client
 * always match cleanly and vertices correspond strictly to percentages.
 */
export function RadarChart({
  axes,
  optionALabel = "Option A",
  optionBLabel = "Option B",
  compact = false,
}: RadarChartProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const safeAxes: RadarAxisPoint[] =
    axes.length >= 3
      ? [...axes.slice(0, 4)]
      : [
          ...axes,
          { name: "Safety", value: 85 },
          { name: "Easy to Undo", value: 80 },
          { name: "Speed", value: 80 },
        ].slice(0, 3);

  const hasComparison = safeAxes.some(
    (axis) => typeof axis.compareValue === "number"
  );

  const count = safeAxes.length;
  const w = compact ? 316 : 340;
  const h = compact ? 220 : 236;
  const cx = w / 2;
  const cy = h / 2 + 12;
  const maxR = compact ? 58 : 66;

  // Start at top (-90 deg) and step clockwise
  const angleFor = (idx: number) => -Math.PI / 2 + (2 * Math.PI * idx) / count;
  const polar = (radius: number, idx: number) => ({
    x: round2(cx + radius * Math.cos(angleFor(idx))),
    y: round2(cy + radius * Math.sin(angleFor(idx))),
  });

  const rings = [0.33, 0.66, 1];
  const ringPolygon = (scale: number) =>
    safeAxes
      .map((_, i) => {
        const pt = polar(maxR * scale, i);
        return `${pt.x},${pt.y}`;
      })
      .join(" ");

  const clampPct = (v: number) => Math.max(0, Math.min(100, v));

  const primaryCoords = safeAxes.map((axis, i) =>
    polar(maxR * (clampPct(axis.value) / 100), i)
  );
  const primaryPoints = primaryCoords.map((p) => `${p.x},${p.y}`).join(" ");

  const compareCoords = hasComparison
    ? safeAxes.map((axis, i) =>
        polar(maxR * (clampPct(axis.compareValue ?? 0) / 100), i)
      )
    : [];
  const comparePoints = compareCoords.map((p) => `${p.x},${p.y}`).join(" ");

  const hoveredAxis = hoveredIdx !== null ? safeAxes[hoveredIdx] : null;
  const delta =
    hoveredAxis && typeof hoveredAxis.compareValue === "number"
      ? hoveredAxis.value - hoveredAxis.compareValue
      : null;

  const ariaSummary = safeAxes
    .map((a) =>
      typeof a.compareValue === "number"
        ? `${a.name}: ${optionBLabel} ${a.value}%, ${optionALabel} ${a.compareValue}%`
        : `${a.name}: ${a.value}%`
    )
    .join("; ");

  return (
    <div className="radar-box">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="radar-svg"
        style={{ width: "100%", height: "auto", maxWidth: w }}
        role="img"
        aria-label={`Trade-off radar chart. ${ariaSummary}`}
      >
        <defs>
          <radialGradient id="soletOptionBFill" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#00E5FF" stopOpacity="0.09" />
          </radialGradient>
        </defs>

        {/* Concentric reference polygons at 33%, 66%, 100% */}
        {rings.map((scale) => (
          <polygon
            key={scale}
            points={ringPolygon(scale)}
            fill="none"
            stroke={scale === 1 ? "#334155" : "#1E293B"}
            strokeWidth={scale === 1 ? 1.2 : 1}
            strokeDasharray={scale === 1 ? undefined : "3 3"}
          />
        ))}

        {/* Axis spokes */}
        {safeAxes.map((_, i) => {
          const outer = polar(maxR, i);
          return (
            <line
              key={`spoke-${i}`}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#1E293B"
              strokeWidth="1.1"
            />
          );
        })}

        {/* Origin center dot */}
        <circle cx={cx} cy={cy} r="2" fill="#475569" />

        {/* Option A polygon (dashed amber) */}
        {hasComparison && (
          <motion.polygon
            points={comparePoints}
            fill="rgba(245, 158, 11, 0.1)"
            stroke="#F59E0B"
            strokeWidth="1.75"
            strokeDasharray="5 3"
            animate={{ points: comparePoints }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.35, ease: "easeOut" }
            }
          />
        )}

        {/* Option B / primary polygon (solid cyan) */}
        <motion.polygon
          points={primaryPoints}
          fill="url(#soletOptionBFill)"
          stroke="#00E5FF"
          strokeWidth="2"
          animate={{ points: primaryPoints }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.35, ease: "easeOut" }
          }
        />

        {/* Vertices, interactive hit areas, and non-overlapping axis labels */}
        {safeAxes.map((axis, i) => {
          const pB = primaryCoords[i];
          const pA = compareCoords[i];
          const outer = polar(maxR, i);
          const isTop = outer.y < cy - maxR * 0.5;
          const isBottom = outer.y > cy + maxR * 0.25;
          const isActive = hoveredIdx === i;

          const labelX = isTop
            ? cx
            : outer.x > cx
              ? round2(Math.min(w - 58, outer.x + 26))
              : round2(Math.max(58, outer.x - 26));
          const labelY = isTop
            ? round2(Math.max(20, outer.y - 24))
            : isBottom
              ? round2(Math.min(h - 20, outer.y + 24))
              : outer.y;

          const shortName =
            axis.name.length > 14 ? `${axis.name.slice(0, 13)}…` : axis.name;

          return (
            <g
              key={`${axis.name}-${i}`}
              className="radar-axis-group"
              tabIndex={0}
              role="button"
              aria-label={
                typeof axis.compareValue === "number"
                  ? `${axis.name}: ${optionBLabel} ${axis.value}% vs ${optionALabel} ${axis.compareValue}%`
                  : `${axis.name}: ${axis.value}%`
              }
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(i)}
              onBlur={() => setHoveredIdx(null)}
            >
              {/* Option A amber vertex */}
              {pA && (
                <circle
                  cx={pA.x}
                  cy={pA.y}
                  r={isActive ? 4.2 : 3}
                  fill="#F59E0B"
                  stroke="#050608"
                  strokeWidth="1"
                />
              )}

              {/* Option B cyan vertex */}
              <circle
                cx={pB.x}
                cy={pB.y}
                r={isActive ? 8 : 6}
                fill="#00E5FF"
                opacity={isActive ? 0.3 : 0.16}
              />
              <circle
                cx={pB.x}
                cy={pB.y}
                r={isActive ? 4.2 : 3.2}
                fill="#00E5FF"
                stroke="#050608"
                strokeWidth="1"
              />

              {/* Generous invisible hit area for mouse hover */}
              <circle cx={outer.x} cy={outer.y} r="22" fill="transparent" />

              {/* Axis label + numeric readout */}
              <text
                x={labelX}
                y={round2(labelY - 3)}
                textAnchor="middle"
                fill={isActive ? "#F8FAFC" : "#CBD5E1"}
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-geist-mono), monospace"
                letterSpacing="0.4"
              >
                {shortName.toUpperCase()}
              </text>
              <text
                x={labelX}
                y={round2(labelY + 10)}
                textAnchor="middle"
                fill="#00E5FF"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="var(--font-geist-mono), monospace"
              >
                {typeof axis.compareValue === "number"
                  ? `${axis.value}% vs ${axis.compareValue}%`
                  : `${axis.value}%`}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend + Hover Delta Tooltip Strip (fixed height -> zero CLS) */}
      <div className="radar-footer-bar">
        {hoveredAxis ? (
          <div className="radar-tooltip-live mono" role="status">
            <span className="radar-tip-name">{hoveredAxis.name}:</span>{" "}
            <span style={{ color: "#00E5FF" }}>{hoveredAxis.value}%</span>
            {typeof hoveredAxis.compareValue === "number" && (
              <>
                <span style={{ color: "#94A3B8" }}> vs </span>
                <span style={{ color: "#F59E0B" }}>
                  {hoveredAxis.compareValue}%
                </span>
                {delta !== null && (
                  <span
                    style={{
                      color: delta >= 0 ? "#00E676" : "#F59E0B",
                      marginLeft: 6,
                    }}
                  >
                    ({delta >= 0 ? `+${delta}%` : `${delta}%`})
                  </span>
                )}
              </>
            )}
          </div>
        ) : hasComparison ? (
          <div className="radar-legend mono">
            <span className="legend-item">
              <span className="legend-swatch legend-swatch-a" />
              {optionALabel}
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch-b" />
              {optionBLabel}
            </span>
          </div>
        ) : (
          <div className="radar-legend mono">
            <span style={{ color: "#94A3B8" }}>
              Hover or focus a point for score details
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
