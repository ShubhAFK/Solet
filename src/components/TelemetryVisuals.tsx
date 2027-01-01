"use client";

import type { ReactNode } from "react";

/**
 * Custom geometric hexagon prism mark for SOLET.
 */
export function SoletMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="rgba(0, 229, 255, 0.08)"
      />
      <polygon
        points="16,7.5 23.5,12 23.5,20 16,24.5 8.5,20 8.5,12"
        stroke="#00E5FF"
        strokeWidth="1.2"
        strokeDasharray="3 2"
      />
      <circle cx="16" cy="16" r="2.6" fill="#00E5FF" />
      <line x1="16" y1="2" x2="16" y2="7.5" stroke="#00E5FF" strokeWidth="1.2" />
      <line x1="16" y1="24.5" x2="16" y2="30" stroke="currentColor" strokeWidth="1.2" />
      <line x1="4" y1="16" x2="8.5" y2="16" stroke="currentColor" strokeWidth="1.2" />
      <line x1="23.5" y1="16" x2="28" y2="16" stroke="#00E5FF" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * Precision dark hardware frame with corner bracket accents and subtle header bar.
 */
export function ChassisFrame({
  code,
  title,
  rightSlot,
  accent = "default",
  className = "",
  children,
}: {
  code?: string;
  title?: string;
  rightSlot?: ReactNode;
  accent?: "default" | "cyan" | "amber" | "crimson";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`chassis chassis-${accent} ${className}`}>
      <span className="fiducial fid-tl" aria-hidden="true" />
      <span className="fiducial fid-tr" aria-hidden="true" />
      <span className="fiducial fid-bl" aria-hidden="true" />
      <span className="fiducial fid-br" aria-hidden="true" />
      <span className="chassis-bevel-notch" aria-hidden="true" />

      {(code || title || rightSlot) && (
        <div className="chassis-rail">
          <div className="chassis-rail-left">
            {code && <span className="chassis-code">{code}</span>}
            {title && <span className="chassis-title">{title}</span>}
          </div>
          {rightSlot && <div className="chassis-rail-right">{rightSlot}</div>}
        </div>
      )}

      <div className="chassis-body">{children}</div>
      <div className="chassis-scale-foot" aria-hidden="true" />
    </div>
  );
}

/**
 * Discrete 20-cell segmented meter bar.
 */
export function SegmentedLedBar({
  value,
  cells = 20,
}: {
  value: number;
  cells?: number;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const litCount = Math.round((clamped / 100) * cells);

  return (
    <div
      className="led-bar"
      role="meter"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: cells }, (_, idx) => {
        const isLit = idx < litCount;
        const zone =
          idx >= Math.floor(cells * 0.8)
            ? "led-emerald"
            : idx >= Math.floor(cells * 0.45)
              ? "led-cyan"
              : "led-ice";
        return (
          <span
            key={idx}
            className={`led-cell ${isLit ? `lit ${zone}` : ""}`}
            style={isLit ? { transitionDelay: `${idx * 16}ms` } : undefined}
          />
        );
      })}
    </div>
  );
}

/**
 * Animated signal bars displayed during live AI analysis.
 */
export function SignalWaveform({ active = true }: { active?: boolean }) {
  const heights = [38, 72, 54, 96, 62, 84, 44, 78, 52];
  return (
    <div
      className={`waveform ${active ? "waveform-active" : ""}`}
      aria-hidden="true"
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className="waveform-bar"
          style={{
            height: `${h}%`,
            animationDelay: `${i * 0.09}s`,
          }}
        />
      ))}
    </div>
  );
}
