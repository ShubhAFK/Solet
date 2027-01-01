"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2, Plus } from "lucide-react";
import { EXAMPLE_SCENARIOS } from "@/data/scenarios";
import { LOGICAL_FRAMEWORKS, type FrameworkId } from "@/types/reasoning";
import { RadarChart } from "@/components/RadarChart";
import { ConfidenceGauge } from "@/components/ConfidenceGauge";
import { ChassisFrame } from "@/components/TelemetryVisuals";

export function ScenarioPreview() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<number | "custom">(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [displayConfidence, setDisplayConfidence] = useState<number>(
    EXAMPLE_SCENARIOS[0].confidence
  );
  const [customQuestion, setCustomQuestion] = useState("");
  const [customFramework, setCustomFramework] =
    useState<FrameworkId>("balanced");

  const prevConfidenceRef = useRef<number>(EXAMPLE_SCENARIOS[0].confidence);

  const selectScenario = (index: number) => {
    if (activeTab === index) return;
    setActiveTab(index);

    const target = EXAMPLE_SCENARIOS[index].confidence;
    if (prefersReducedMotion) {
      prevConfidenceRef.current = target;
      setDisplayConfidence(target);
      return;
    }

    setIsUpdating(true);
    const startVal = prevConfidenceRef.current;
    const startTime = performance.now();
    const duration = 300;

    let rafId = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = startVal + (target - startVal) * eased;
      setDisplayConfidence(Math.round(nextVal * 10) / 10);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevConfidenceRef.current = target;
        setDisplayConfidence(target);
        setIsUpdating(false);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  };

  // Keyboard shortcuts: 1, 2, 3 switch example scenarios when not typing
  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "1") selectScenario(0);
      if (e.key === "2") selectScenario(1);
      if (e.key === "3") selectScenario(2);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, prefersReducedMotion]);

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customQuestion.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set("q", trimmed);
    params.set("framework", customFramework);
    router.push(`/lab?${params.toString()}`);
  };

  const scenario =
    typeof activeTab === "number"
      ? EXAMPLE_SCENARIOS[activeTab]
      : EXAMPLE_SCENARIOS[0];

  const headerRight =
    activeTab === "custom"
      ? "YOUR QUESTION · LIVE RUN"
      : isUpdating
        ? "UPDATING EXAMPLE..."
        : "3 CRITERIA · 2 OPTIONS";

  return (
    <ChassisFrame
      code="EXAMPLE"
      title="INTERACTIVE DECISION PREVIEW"
      accent="cyan"
      rightSlot={
        <span className="mono preview-header-status">{headerRight}</span>
      }
    >
      {/* Zone 1: Scenario Tabs + Try Your Own */}
      <div
        className="preview-tab-bar"
        role="tablist"
        aria-label="Example decision scenarios"
      >
        {EXAMPLE_SCENARIOS.map((item, idx) => {
          const isSelected = activeTab === idx;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`preview-tab-btn ${isSelected ? "active" : ""}`}
              onClick={() => selectScenario(idx)}
            >
              <span className="tab-shortcut mono">{item.shortcut}</span>
              <span>{item.tabLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "custom"}
          className={`preview-tab-btn preview-tab-custom ${
            activeTab === "custom" ? "active" : ""
          }`}
          onClick={() => setActiveTab("custom")}
        >
          <Plus size={12} />
          <span>Try Your Own</span>
        </button>
      </div>

      {activeTab === "custom" ? (
        <form onSubmit={handleCustomSubmit} className="custom-preview-form">
          <div className="optical-well">
            <label htmlFor="hero-custom-question" className="well-label">
              <span>YOUR DECISION</span>
              <span style={{ color: "#00E5FF" }}>OPENS IN DECISION STUDIO</span>
            </label>
            <textarea
              id="hero-custom-question"
              rows={4}
              className="terminal-textarea"
              style={{ minHeight: 112 }}
              placeholder="Example: Should we build our own billing system or pay for Stripe to launch faster?"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
            />
          </div>

          <div>
            <div className="field-head">
              <span>Pick a framework</span>
            </div>
            <div className="modal-fw-row">
              {LOGICAL_FRAMEWORKS.map((fw) => (
                <button
                  key={fw.id}
                  type="button"
                  className={`console-switch ${
                    customFramework === fw.id ? "active" : ""
                  }`}
                  onClick={() => setCustomFramework(fw.id)}
                >
                  <span>{fw.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn-cyan-solid"
            style={{ width: "100%" }}
          >
            <span>Test in Decision Studio</span>
            <ArrowRight size={15} className="btn-arrow" />
          </button>
        </form>
      ) : (
        <div
          className={`preview-content-wrap ${isUpdating ? "is-updating" : ""}`}
        >
          {/* Zone 2: Dilemma Prompt Box with Option A (Amber) vs Option B (Cyan) */}
          <div className="optical-well">
            <div className="well-label">
              <span>EXAMPLE QUESTION</span>
              <span style={{ color: "#00E5FF" }}>
                {scenario.frameworkLabel.toUpperCase()}
              </span>
            </div>
            <p className="preview-question-text">{scenario.question}</p>
            <div className="option-pills-row">
              <span className="option-pill option-pill-a mono">
                <span className="option-dot option-dot-a" />
                Option A: {scenario.optionALabel}
              </span>
              <span className="option-pill option-pill-b mono">
                <span className="option-dot option-dot-b" />
                Option B: {scenario.optionBLabel}
              </span>
            </div>
          </div>

          {/* Zone 3: Dual-Polygon Radar Chart (Left) + Precision Confidence Gauge (Right) */}
          <div className="preview-charts-grid">
            <RadarChart
              axes={scenario.axes.map((a) => ({
                name: a.name,
                value: a.optionB,
                compareValue: a.optionA,
              }))}
              optionALabel={scenario.optionALabel}
              optionBLabel={scenario.optionBLabel}
              compact
            />
            <ConfidenceGauge
              value={displayConfidence}
              verdictLabel={`VERDICT: ${scenario.optionBLabel.toUpperCase()}`}
              compact
            />
          </div>

          {/* Zone 4: 2-Row Conclusion Strip (Verdict + Best Case Against This) */}
          <div className="conclusion-strip">
            <div className="verdict-row">
              <div className="verdict-row-head mono">
                <CheckCircle2 size={13} style={{ color: "#00E5FF" }} />
                <span>VERDICT (EXAMPLE): {scenario.verdictTitle}</span>
              </div>
              <p className="verdict-row-text">{scenario.verdictReason}</p>
            </div>

            <div className="counter-row">
              <div className="counter-row-head mono">
                <AlertTriangle size={13} style={{ color: "#F59E0B" }} />
                <span>BEST CASE AGAINST THIS</span>
              </div>
              <p className="counter-row-text">{scenario.counterargument}</p>
            </div>
          </div>
        </div>
      )}
    </ChassisFrame>
  );
}
