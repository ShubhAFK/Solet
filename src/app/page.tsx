"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Command,
  FileDown,
  Layers,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import LoginButton from "@/components/LoginButton";
import { ScenarioPreview } from "@/components/ScenarioPreview";
import { QuickLauncherModal } from "@/components/QuickLauncherModal";
import { ChassisFrame, SoletMark } from "@/components/TelemetryVisuals";
import { HOW_IT_WORKS_STEPS } from "@/data/scenarios";
import { LOGICAL_FRAMEWORKS, type FrameworkId } from "@/types/reasoning";

const STEP_ICONS = [SlidersHorizontal, Layers, Scale, FileDown] as const;

type SectionId = "how-it-works" | "frameworks" | "pricing";

export default function Home() {
  const [selectedFrameworkId, setSelectedFrameworkId] =
    useState<FrameworkId>("first-principles");
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [launcherOpen, setLauncherOpen] = useState(false);

  const activeFramework =
    LOGICAL_FRAMEWORKS.find((f) => f.id === selectedFrameworkId) ??
    LOGICAL_FRAMEWORKS[0];

  // Global Cmd/Ctrl + K quick decision launcher
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLauncherOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Active-section scroll-spy for navbar links
  useEffect(() => {
    const sectionIds: SectionId[] = ["how-it-works", "frameworks", "pricing"];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      {/* Sticky Command Header */}
      <header className="cmd-header">
        <div className="container cmd-header-inner">
          <Link href="/" className="brand-lockup">
            <SoletMark size={26} />
            <span className="brand-title">SOLET</span>
          </Link>

          <nav className="cmd-nav" aria-label="Main navigation">
            <a
              href="#how-it-works"
              className={`cmd-nav-link ${
                activeSection === "how-it-works" ? "is-active" : ""
              }`}
            >
              01 // How It Works
            </a>
            <a
              href="#frameworks"
              className={`cmd-nav-link ${
                activeSection === "frameworks" ? "is-active" : ""
              }`}
            >
              02 // Frameworks
            </a>
            <a
              href="#pricing"
              className={`cmd-nav-link ${
                activeSection === "pricing" ? "is-active" : ""
              }`}
            >
              03 // Pricing
            </a>
            <Link href="/lab" className="cmd-nav-link">
              Decision Studio
            </Link>
          </nav>

          <div className="cmd-right">
            <button
              type="button"
              className="tactile-ghost hide-mobile"
              onClick={() => setLauncherOpen(true)}
              aria-label="Open quick decision launcher"
              title="Quick decision launcher (Ctrl+K or Cmd+K)"
            >
              <Command size={12} />
              <span>K</span>
            </button>
            <LoginButton />
            <Link href="/lab" className="btn-cyan-solid btn-cyan-nav hide-mobile">
              <span>Test a Decision</span>
              <ArrowRight size={14} className="btn-arrow" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="hero-band" aria-labelledby="hero-headline">
          <div className="container hero-split">
            <div className="hero-left">
              <div className="hero-kicker">
                <span className="led-pip led-pip-cyan" />
                <span>AI DECISION ASSISTANT</span>
              </div>

              <h1 id="hero-headline" className="hero-h1">
                REASON BEYOND <br />
                <span className="hero-h1-accent">INTUITION.</span>
              </h1>

              <p className="hero-lead">
                Stuck between two hard choices? SOLET compares them, scores the
                trade-offs and shows the biggest blind spot before you decide.
              </p>

              <div className="hero-cta-group">
                <Link href="/lab" className="btn-cyan-solid btn-cyan-lg">
                  <span>Test a Decision</span>
                  <ArrowRight size={16} className="btn-arrow" />
                </Link>
                <a
                  href="#how-it-works"
                  className="tactile-secondary tactile-btn-lg"
                >
                  <span>See How It Works</span>
                </a>
              </div>

              <p className="hero-micro-proof mono">
                No sign-up required · Export to Markdown or JSON · 5 Reasoning
                Frameworks
              </p>

              <p className="hero-kbd-hint mono hide-mobile">
                Tip: Press <span className="keycap">1</span>{" "}
                <span className="keycap">2</span>{" "}
                <span className="keycap">3</span> to switch examples or{" "}
                <span className="keycap">Ctrl+K</span> to type your own.
              </p>
            </div>

            <div className="hero-right">
              <ScenarioPreview />
            </div>
          </div>
        </section>

        {/* 01 // How It Works */}
        <section
          id="how-it-works"
          className="tech-section"
          aria-labelledby="how-heading"
        >
          <div className="container">
            <div className="section-head-row">
              <div>
                <span className="section-tag">01 // HOW IT WORKS</span>
                <h2 id="how-heading" className="section-h2">
                  From a tough question to a clear trade-off check.
                </h2>
              </div>
              <p className="section-sub">
                Every decision runs through a structured prompt, returns scored
                criteria, and highlights what could make the opposite choice
                better.
              </p>
            </div>

            <div className="bus-grid">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = STEP_ICONS[idx];
                return (
                  <ChassisFrame
                    key={item.step}
                    code={`STEP ${item.step}`}
                    rightSlot={
                      <span className="mono step-detail-tag">{item.detail}</span>
                    }
                  >
                    <div className="bus-node">
                      <div className="bus-node-head">
                        <div className="bus-icon-box">
                          <Icon size={17} />
                        </div>
                        <span className="led-pip led-pip-emerald" />
                      </div>
                      <h3 className="bus-node-title">{item.title}</h3>
                      <p className="bus-node-desc">{item.description}</p>
                    </div>
                  </ChassisFrame>
                );
              })}
            </div>
          </div>
        </section>

        {/* 02 // Frameworks */}
        <section
          id="frameworks"
          className="tech-section"
          aria-labelledby="frameworks-heading"
        >
          <div className="container">
            <div className="section-head-row">
              <div>
                <span className="section-tag">02 // FRAMEWORKS</span>
                <h2 id="frameworks-heading" className="section-h2">
                  Five reasoning frameworks you can inspect.
                </h2>
              </div>
              <p className="section-sub">
                Click any framework below to see its core rule, scoring focus,
                and the exact instruction sent to the model.
              </p>
            </div>

            <div className="lens-bank-grid">
              <div
                className="lens-keys"
                role="tablist"
                aria-label="Reasoning frameworks"
              >
                {LOGICAL_FRAMEWORKS.map((fw) => {
                  const isActive = fw.id === activeFramework.id;
                  return (
                    <button
                      key={fw.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedFrameworkId(fw.id)}
                      className={`lens-key-btn ${isActive ? "active" : ""}`}
                    >
                      <div className="lens-key-left">
                        <span
                          className={`led-pip ${
                            isActive ? "led-pip-cyan" : ""
                          }`}
                        />
                        <div>
                          <div className="lens-key-code">{fw.code}</div>
                          <div className="lens-key-name">{fw.label}</div>
                        </div>
                      </div>
                      <ArrowRight
                        size={14}
                        style={{
                          color: isActive ? "#00E5FF" : "#94A3B8",
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              <ChassisFrame
                code={activeFramework.code}
                title="FRAMEWORK BREAKDOWN"
                accent="cyan"
                rightSlot={
                  <Link
                    href={`/lab?framework=${activeFramework.id}`}
                    className="btn-cyan-solid btn-cyan-sm"
                  >
                    <span>Use in Decision Studio</span>
                    <ArrowRight size={13} className="btn-arrow" />
                  </Link>
                }
              >
                <h3 className="framework-panel-title">
                  {activeFramework.label}
                </h3>

                <div className="axiom-trio">
                  <div className="axiom-cell">
                    <span className="axiom-cell-k">01 // CORE RULE</span>
                    <p className="axiom-cell-v">{activeFramework.coreRule}</p>
                  </div>
                  <div className="axiom-cell">
                    <span className="axiom-cell-k">02 // MAIN GOAL</span>
                    <p className="axiom-cell-v">{activeFramework.goal}</p>
                  </div>
                  <div className="axiom-cell">
                    <span className="axiom-cell-k">
                      03 // BLIND SPOT IT CATCHES
                    </span>
                    <p className="axiom-cell-v">
                      {activeFramework.blindSpotGuard}
                    </p>
                  </div>
                </div>

                {/* Weighting + Exact Prompt Rule */}
                <div className="framework-inspect-grid">
                  <div className="optical-well">
                    <div className="well-label">
                      <span>DEFAULT FOCUS WEIGHTS</span>
                      <span>100% TOTAL</span>
                    </div>
                    <div className="weight-list">
                      {activeFramework.weights.map((item) => (
                        <div key={item.label} className="weight-row">
                          <div className="weight-meta mono">
                            <span>{item.label}</span>
                            <span style={{ color: "#00E5FF" }}>
                              {item.weight}%
                            </span>
                          </div>
                          <div className="weight-track">
                            <div
                              className="weight-fill"
                              style={{ width: `${item.weight}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="optical-well">
                    <div className="well-label">
                      <span>PROMPT RULE USED BY ENGINE</span>
                      <span style={{ color: "#00E676" }}>ACTIVE</span>
                    </div>
                    <p className="prompt-rule-text">
                      &ldquo;{activeFramework.promptDirective}&rdquo;
                    </p>
                  </div>
                </div>
              </ChassisFrame>
            </div>
          </div>
        </section>

        {/* 03 // Pricing */}
        <section
          id="pricing"
          className="tech-section"
          aria-labelledby="pricing-heading"
        >
          <div className="container">
            <div className="section-head-row">
              <div>
                <span className="section-tag">03 // PRICING</span>
                <h2 id="pricing-heading" className="section-h2">
                  Start free in Decision Studio.
                </h2>
              </div>
              <p className="section-sub">
                Every core feature works right now for free—no account required.
                Team features are planned next.
              </p>
            </div>

            <div className="tiers-split">
              <ChassisFrame
                code="FREE"
                title="AVAILABLE NOW"
                accent="cyan"
                rightSlot={
                  <span className="tele-tag tele-tag-emerald">LIVE</span>
                }
              >
                <div className="price-head">
                  <h3 className="price-name">Free Plan</h3>
                  <span className="price-amount mono">$0</span>
                </div>
                <p className="price-desc">
                  Everything currently built into SOLET Decision Studio—ready to
                  use with no sign-up wall.
                </p>

                <ul className="tier-list-tech">
                  <li>
                    <Check size={15} />
                    <span>All 5 structured reasoning frameworks</span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>
                      Trade-off radar chart, confidence gauge, and step-by-step
                      logic
                    </span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>
                      &ldquo;Best Case Against This&rdquo; blind-spot check on
                      every run
                    </span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>
                      One-click copy to Markdown or JSON + browser session
                      history
                    </span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>Optional Google sign-in via Supabase</span>
                  </li>
                </ul>

                <Link
                  href="/lab"
                  className="btn-cyan-solid"
                  style={{ width: "100%" }}
                >
                  <span>Test a Decision</span>
                  <ArrowRight size={15} className="btn-arrow" />
                </Link>
              </ChassisFrame>

              <ChassisFrame
                code="PRO"
                title="PLANNED FEATURES"
                rightSlot={
                  <span className="tele-tag tele-tag-cyan">COMING SOON</span>
                }
              >
                <div className="price-head">
                  <h3 className="price-name">Pro Plan</h3>
                  <span className="price-amount mono">TBA</span>
                </div>
                <p className="price-desc">
                  Planned tools for founders and teams who want deeper
                  comparisons and shared decision records.
                </p>

                <ul className="tier-list-tech">
                  <li>
                    <Check size={15} />
                    <span>
                      Compare one question across all 5 frameworks at once
                    </span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>
                      Create and save custom scoring rules for your team
                    </span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>
                      Organized folders, tags, and cloud decision history
                    </span>
                  </li>
                  <li>
                    <Check size={15} />
                    <span>Read-only share links for teammates</span>
                  </li>
                </ul>

                <Link
                  href="/lab"
                  className="tactile-secondary"
                  style={{ width: "100%" }}
                >
                  <span>Try Free Decision Studio Now</span>
                  <ArrowRight size={14} />
                </Link>
              </ChassisFrame>
            </div>
          </div>
        </section>
      </main>

      <footer className="tech-footer">
        <div className="container tech-footer-inner">
          <div className="footer-brand-note mono">
            <ShieldCheck size={14} style={{ color: "#00E676" }} />
            <span>SOLET · AI DECISION ASSISTANT · SERVER-SIDE API KEY</span>
          </div>
          <nav className="footer-nav mono" aria-label="Footer navigation">
            <Link href="/lab">Decision Studio</Link>
            <a href="#how-it-works">How It Works</a>
            <a href="#frameworks">Frameworks</a>
            <a href="#pricing">Pricing</a>
            <a
              href="https://github.com/ShubhAFK/Solet"
              target="_blank"
              rel="noreferrer"
              style={{ color: "#00E5FF" }}
            >
              GitHub
            </a>
          </nav>
        </div>
      </footer>

      <QuickLauncherModal
        open={launcherOpen}
        onClose={() => setLauncherOpen(false)}
      />
    </div>
  );
}
