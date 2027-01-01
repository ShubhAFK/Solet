"use client";

import {
  Suspense,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Cpu,
  History,
  RefreshCcw,
  RotateCcw,
  Send,
  Shield,
  SlidersHorizontal,
} from "lucide-react";
import LoginButton from "@/components/LoginButton";
import { RadarChart } from "@/components/RadarChart";
import { ConfidenceGauge } from "@/components/ConfidenceGauge";
import {
  ChassisFrame,
  SegmentedLedBar,
  SignalWaveform,
  SoletMark,
} from "@/components/TelemetryVisuals";
import { getSupabaseClientOrNull } from "@/lib/supabase";
import {
  LOGICAL_FRAMEWORKS,
  VALID_FRAMEWORK_IDS,
  getFrameworkDefinition,
  type FrameworkId,
  type ReasoningResult,
} from "@/types/reasoning";

interface HistoryEntry {
  id: string;
  dilemma: string;
  constraints: string;
  framework: FrameworkId;
  result: ReasoningResult;
  createdAt: string;
}

const MAX_CHARS = 4000;
const CLIENT_REQUEST_TIMEOUT_MS = 28000;
const SESSION_LOOKUP_TIMEOUT_MS = 1200;
const SESSION_STORAGE_KEY = "solet_lab_session_history_v1";
const EMPTY_HISTORY: HistoryEntry[] = [];

const historyListeners = new Set<() => void>();
let cachedHistoryRaw: string | null = null;
let cachedHistorySnapshot: HistoryEntry[] = EMPTY_HISTORY;

function subscribeHistory(callback: () => void) {
  historyListeners.add(callback);
  return () => {
    historyListeners.delete(callback);
  };
}

function getHistorySnapshot(): HistoryEntry[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw === cachedHistoryRaw) return cachedHistorySnapshot;
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistorySnapshot = EMPTY_HISTORY;
      return cachedHistorySnapshot;
    }
    const parsed = JSON.parse(raw) as HistoryEntry[];
    cachedHistorySnapshot = Array.isArray(parsed)
      ? parsed.slice(0, 8)
      : EMPTY_HISTORY;
    return cachedHistorySnapshot;
  } catch {
    return EMPTY_HISTORY;
  }
}

function getServerHistorySnapshot(): HistoryEntry[] {
  return EMPTY_HISTORY;
}

function saveHistorySnapshot(nextHistory: HistoryEntry[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(nextHistory.slice(0, 8));
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
    cachedHistoryRaw = serialized;
    cachedHistorySnapshot = nextHistory.slice(0, 8);
    historyListeners.forEach((listener) => listener());
  } catch {
    // Ignore storage quota errors
  }
}

const TRACE_STEPS = [
  { code: "01", label: "Checking your question and framework" },
  { code: "02", label: "Running AI comparison on server" },
  { code: "03", label: "Scoring key trade-offs" },
  { code: "04", label: "Finding the best case against this pick" },
] as const;

const PRESET_QUESTIONS = [
  {
    code: "Product Launch",
    framework: "first-principles" as FrameworkId,
    dilemma:
      "Should we launch our new feature right before Friday's demo, or wait 3 days to finish stress-testing it?",
    constraints: "Demo is in front of early customers; 3 people on call.",
  },
  {
    code: "Job Offer",
    framework: "balanced" as FrameworkId,
    dilemma:
      "Should I take a higher-paying job at a large company with slower growth, or join a small startup with more ownership and higher risk?",
    constraints: "12 months of savings; wanting to grow faster.",
  },
  {
    code: "Team Policy",
    framework: "kantian" as FrameworkId,
    dilemma:
      "Should we tell customers when an AI answers their support ticket, or keep it unlabeled so fewer people ask for a human?",
    constraints: "Customer trust matters for renewals.",
  },
] as const;

function formatMarkdownReport(
  dilemma: string,
  constraints: string,
  result: ReasoningResult
): string {
  const fw = getFrameworkDefinition(result.framework);
  const lines = [
    `# SOLET Decision Report`,
    ``,
    `- **Framework**: ${fw.label}`,
    `- **Confidence**: ${result.confidence}%`,
    ...(result.meta
      ? [
          `- **Model**: \`${result.meta.model}\``,
          `- **Time**: ${(result.meta.latencyMs / 1000).toFixed(1)}s`,
        ]
      : []),
    ``,
    `## Question`,
    dilemma,
    ...(constraints ? [``, `## Limits & Context`, constraints] : []),
    ``,
    `## Recommended Choice`,
    result.recommendation,
    ...(result.summary ? [``, result.summary] : []),
    ``,
    `## Criteria Scores`,
    ...result.perspectives.map(
      (p) =>
        `- **${p.name}**: ${p.value}% (${p.impact} Impact)${p.rationale ? ` — ${p.rationale}` : ""}`
    ),
    ...(result.reasoning_steps?.length
      ? [
          ``,
          `## Step-by-Step Reasoning`,
          ...result.reasoning_steps.map((s, i) => `${i + 1}. ${s}`),
        ]
      : []),
    ...(result.counterargument
      ? [``, `## Best Case Against This`, result.counterargument]
      : []),
  ];
  return lines.join("\n");
}

async function getOptionalUserId(): Promise<string | undefined> {
  const supabase = getSupabaseClientOrNull();
  if (!supabase) return undefined;

  try {
    const sessionPromise = supabase.auth
      .getSession()
      .then((res) => res.data?.session?.user?.id)
      .catch(() => undefined);
    const timeoutPromise = new Promise<undefined>((resolve) =>
      setTimeout(() => resolve(undefined), SESSION_LOOKUP_TIMEOUT_MS)
    );
    return await Promise.race([sessionPromise, timeoutPromise]);
  } catch {
    return undefined;
  }
}

function DecisionStudioContent() {
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const paramFramework = searchParams.get("framework");
  const paramQuestion = searchParams.get("q") || "";
  const initialFramework: FrameworkId =
    paramFramework && VALID_FRAMEWORK_IDS.has(paramFramework as FrameworkId)
      ? (paramFramework as FrameworkId)
      : "balanced";

  const [dilemma, setDilemma] = useState(paramQuestion);
  const [constraints, setConstraints] = useState("");
  const [showConstraints, setShowConstraints] = useState(false);
  const [framework, setFramework] = useState<FrameworkId>(initialFramework);
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [result, setResult] = useState<ReasoningResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<null | "md" | "json">(null);
  const inFlightRef = useRef(false);

  const history = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getServerHistorySnapshot
  );

  const activeFrameworkDef = getFrameworkDefinition(framework);

  const handleReason = async () => {
    const trimmedDilemma = dilemma.trim();
    if (!trimmedDilemma || inFlightRef.current) return;

    inFlightRef.current = true;
    setIsProcessing(true);
    setStep(0);
    setElapsedMs(0);
    setResult(null);
    setErrorMsg(null);
    setCopiedMode(null);

    const startedAt = Date.now();
    const timerInterval = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 80);

    const stepInterval = setInterval(() => {
      setStep((prev) => (prev < TRACE_STEPS.length - 1 ? prev + 1 : prev));
    }, 550);

    const controller = new AbortController();
    const requestTimer = setTimeout(
      () => controller.abort(),
      CLIENT_REQUEST_TIMEOUT_MS
    );

    try {
      const userId = await getOptionalUserId();

      const response = await fetch("/api/reason", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dilemma: trimmedDilemma,
          constraints: constraints.trim() || undefined,
          framework,
          user_id: userId,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as ReasoningResult & {
        error?: string;
      };

      if (!response.ok || data.error || !data.recommendation) {
        throw new Error(
          data.error ||
            `Could not complete the comparison (HTTP ${response.status}). Please try again.`
        );
      }

      clearTimeout(requestTimer);
      clearInterval(stepInterval);
      clearInterval(timerInterval);
      setStep(TRACE_STEPS.length - 1);
      setElapsedMs(Date.now() - startedAt);
      setResult(data);
      setIsProcessing(false);
      inFlightRef.current = false;

      const entry: HistoryEntry = {
        id: `${Date.now()}`,
        dilemma: trimmedDilemma,
        constraints: constraints.trim(),
        framework,
        result: data,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      saveHistorySnapshot([entry, ...history].slice(0, 8));
    } catch (error) {
      clearTimeout(requestTimer);
      clearInterval(stepInterval);
      clearInterval(timerInterval);
      const isAbort = error instanceof Error && error.name === "AbortError";
      setErrorMsg(
        isAbort
          ? "The request took too long to reply. Please try again."
          : error instanceof Error
            ? error.message
            : "Something went wrong while scoring your decision."
      );
      setIsProcessing(false);
      inFlightRef.current = false;
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleReason();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleReason();
    }
  };

  const handleCopy = async (mode: "md" | "json") => {
    if (!result) return;
    const text =
      mode === "md"
        ? formatMarkdownReport(dilemma, constraints, result)
        : JSON.stringify(result, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleReset = () => {
    setDilemma("");
    setConstraints("");
    setResult(null);
    setErrorMsg(null);
    setCopiedMode(null);
  };

  const applyPreset = (preset: (typeof PRESET_QUESTIONS)[number]) => {
    setDilemma(preset.dilemma);
    setConstraints(preset.constraints);
    setShowConstraints(true);
    setFramework(preset.framework);
    setErrorMsg(null);
  };

  const loadHistoryEntry = (entry: HistoryEntry) => {
    setDilemma(entry.dilemma);
    setConstraints(entry.constraints);
    setShowConstraints(Boolean(entry.constraints));
    setFramework(entry.framework);
    setResult(entry.result);
    setErrorMsg(null);
    setCopiedMode(null);
  };

  return (
    <div className="lab-shell">
      {/* Top Header */}
      <header className="cmd-header">
        <div className="container-wide cmd-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Link href="/" className="brand-lockup">
              <SoletMark size={25} />
              <div className="brand-meta">
                <span className="brand-title">SOLET</span>
                <span className="brand-rev">DECISION STUDIO</span>
              </div>
            </Link>
            <Link href="/" className="tactile-ghost hide-mobile">
              <ArrowLeft size={13} />
              <span>Home</span>
            </Link>
          </div>

          <div className="cmd-right">
            <LoginButton />
          </div>
        </div>
      </header>

      <main className="lab-main">
        <div className="container-wide">
          {/* Status Strip (real state only) */}
          <div className="telemetry-ribbon">
            <div className="ribbon-group">
              <span className="ribbon-stat">
                <Shield size={13} style={{ color: "#00E676" }} />
                Server-side API key
              </span>
              <span className="ribbon-stat">
                <SlidersHorizontal size={13} style={{ color: "#00E5FF" }} />
                Framework: {activeFrameworkDef.shortLabel}
              </span>
            </div>
            <div className="ribbon-group">
              {isProcessing && <SignalWaveform active />}
              <span className="ribbon-stat" style={{ color: "#00E5FF" }}>
                {isProcessing
                  ? `Working · ${(elapsedMs / 1000).toFixed(1)}s`
                  : result?.meta?.latencyMs
                    ? `Last run: ${(result.meta.latencyMs / 1000).toFixed(1)}s`
                    : "Ready"}
              </span>
            </div>
          </div>

          <div className="lab-workbench">
            {/* LEFT: Input Panel */}
            <div className="lab-stack">
              <ChassisFrame
                code="INPUT"
                title="YOUR DECISION"
                accent="cyan"
                rightSlot={
                  <span className="mono step-detail-tag">
                    MAX {MAX_CHARS} CHARS
                  </span>
                }
              >
                <form onSubmit={handleFormSubmit}>
                  <div className="field-head">
                    <span>01 // Choose a Framework</span>
                    <span style={{ color: "#00E5FF" }}>
                      {activeFrameworkDef.shortLabel}
                    </span>
                  </div>
                  <div
                    className="fw-bank"
                    role="radiogroup"
                    aria-label="Reasoning framework"
                  >
                    {LOGICAL_FRAMEWORKS.map((fw, idx) => {
                      const active = framework === fw.id;
                      return (
                        <button
                          key={fw.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setFramework(fw.id)}
                          className={`fw-switch ${active ? "active" : ""} ${
                            idx === 0 ? "fw-switch-wide" : ""
                          }`}
                        >
                          <span>{fw.shortLabel}</span>
                          <span
                            className={`led-pip ${
                              active ? "led-pip-cyan" : ""
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="field-head">
                    <span>02 // Try an Example</span>
                  </div>
                  <div className="cartridge-row">
                    {PRESET_QUESTIONS.map((preset) => (
                      <button
                        key={preset.code}
                        type="button"
                        className="cartridge-btn"
                        onClick={() => applyPreset(preset)}
                      >
                        Example: {preset.code}
                      </button>
                    ))}
                  </div>

                  <label htmlFor="dilemma-input" className="field-head">
                    <span>03 // Your Question</span>
                    <span>
                      {dilemma.length} / {MAX_CHARS}
                    </span>
                  </label>
                  <textarea
                    id="dilemma-input"
                    className="terminal-textarea"
                    maxLength={MAX_CHARS}
                    placeholder="Write the two options you are choosing between and what matters most..."
                    value={dilemma}
                    onChange={(e) => setDilemma(e.target.value)}
                    onKeyDown={handleTextareaKeyDown}
                  />
                  <div className="ruler-strip">
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span className="keycap">ENTER ↵</span> Run
                      <span style={{ opacity: 0.5 }}>·</span>
                      <span className="keycap">SHIFT+↵</span> New line
                    </span>
                    {dilemma && (
                      <button
                        type="button"
                        onClick={handleReset}
                        className="mono"
                        style={{
                          background: "none",
                          border: "none",
                          color: "#CBD5E1",
                          cursor: "pointer",
                          fontSize: 11,
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="constraints-trigger"
                    onClick={() => setShowConstraints((prev) => !prev)}
                  >
                    {showConstraints ? (
                      <ChevronUp size={13} />
                    ) : (
                      <ChevronDown size={13} />
                    )}
                    <span>
                      {showConstraints
                        ? "Hide Extra Context"
                        : "+ Add Budget, Deadline, or Context (Optional)"}
                    </span>
                  </button>

                  {showConstraints && (
                    <div style={{ marginBottom: 16 }}>
                      <input
                        type="text"
                        className="terminal-input"
                        maxLength={1000}
                        placeholder="Example: 3-day deadline, tight budget, small team..."
                        value={constraints}
                        onChange={(e) => setConstraints(e.target.value)}
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn-cyan-solid btn-cyan-lg"
                    style={{ width: "100%" }}
                    disabled={isProcessing || !dilemma.trim()}
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCcw size={15} className="spin" />
                        <span>
                          Comparing choices... ({(elapsedMs / 1000).toFixed(1)}s)
                        </span>
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        <span>Test This Decision</span>
                      </>
                    )}
                  </button>
                </form>
              </ChassisFrame>

              {history.length > 0 && (
                <ChassisFrame
                  code="HISTORY"
                  title="RECENT DECISIONS"
                  rightSlot={
                    <span
                      className="mono"
                      style={{
                        fontSize: 11,
                        color: "#00E5FF",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <History size={12} />
                      {history.length} saved
                    </span>
                  }
                >
                  <div className="tape-list">
                    {history.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        className="tape-entry"
                        onClick={() => loadHistoryEntry(entry)}
                      >
                        <span className="tape-q">{entry.dilemma}</span>
                        <div className="tape-meta">
                          <span>
                            {getFrameworkDefinition(entry.framework).shortLabel}{" "}
                            ·{" "}
                            <strong style={{ color: "#00E676" }}>
                              {entry.result.confidence}%
                            </strong>
                          </span>
                          <span>{entry.createdAt}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </ChassisFrame>
              )}
            </div>

            {/* RIGHT: Output Panel */}
            <div className="lab-stack">
              <ChassisFrame
                code="RESULT"
                title="DECISION BREAKDOWN"
                accent={errorMsg ? "crimson" : result ? "cyan" : "default"}
                rightSlot={
                  <span className="mono step-detail-tag">
                    {isProcessing
                      ? "RUNNING"
                      : result
                        ? "COMPLETE"
                        : errorMsg
                          ? "ERROR"
                          : "WAITING"}
                  </span>
                }
                className="matrix-deck"
              >
                {/* WAITING */}
                {!isProcessing && !result && !errorMsg && (
                  <div className="standby-view">
                    <div className="reticle-spin">
                      <SoletMark size={58} />
                    </div>
                    <div>
                      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
                        Ready when you are
                      </h2>
                      <p
                        style={{
                          fontSize: 14,
                          color: "#CBD5E1",
                          maxWidth: 420,
                          margin: "0 auto",
                        }}
                      >
                        Enter your choices on the left or click an example to
                        get a scored recommendation, trade-off chart, and the
                        best case against it.
                      </p>
                    </div>
                  </div>
                )}

                {/* ERROR */}
                {!isProcessing && errorMsg && (
                  <div className="fault-box">
                    <AlertTriangle size={32} style={{ color: "#FF3358" }} />
                    <div
                      className="mono"
                      style={{
                        fontSize: 11,
                        letterSpacing: "0.12em",
                        color: "#FF3358",
                      }}
                    >
                      COULD NOT FINISH COMPARISON
                    </div>
                    <p
                      style={{
                        fontSize: 14,
                        color: "#FECDD3",
                        maxWidth: 420,
                      }}
                    >
                      {errorMsg}
                    </p>
                    <button
                      type="button"
                      className="tactile-secondary"
                      onClick={() => void handleReason()}
                      style={{ marginTop: 6 }}
                    >
                      <RotateCcw size={13} />
                      <span>Try Again</span>
                    </button>
                  </div>
                )}

                {/* PROCESSING */}
                {isProcessing && (
                  <div className="trace-view">
                    <div className="trace-top-bar">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <SignalWaveform active />
                        <span>
                          Running {activeFrameworkDef.shortLabel}
                        </span>
                      </span>
                      <span>{(elapsedMs / 1000).toFixed(1)}s</span>
                    </div>

                    <div className="trace-steps">
                      {TRACE_STEPS.map((item, idx) => {
                        const isDone = step > idx;
                        const isCurrent = step === idx;
                        return (
                          <div
                            key={item.code}
                            className={`trace-line ${isCurrent ? "active" : ""} ${
                              isDone ? "done" : ""
                            }`}
                          >
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 10,
                              }}
                            >
                              <span
                                className={`led-pip ${
                                  isDone
                                    ? "led-pip-emerald"
                                    : isCurrent
                                      ? "led-pip-cyan"
                                      : ""
                                }`}
                              />
                              <span>
                                [{item.code}] {item.label}
                              </span>
                            </span>
                            <span>
                              {isDone ? "DONE" : isCurrent ? "NOW" : "NEXT"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* RESULT */}
                <AnimatePresence mode="wait">
                  {result && !isProcessing && (
                    <motion.div
                      key={result.meta?.timestamp ?? "result"}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="result-deck"
                    >
                      <div className="result-toolbar">
                        <div className="result-tags">
                          <span className="tele-tag tele-tag-cyan">
                            {getFrameworkDefinition(result.framework).shortLabel}
                          </span>
                          {result.meta?.model && (
                            <span className="tele-tag">
                              <Cpu size={11} />
                              {result.meta.model}
                            </span>
                          )}
                          {typeof result.meta?.latencyMs === "number" && (
                            <span className="tele-tag">
                              <Clock size={11} />
                              {(result.meta.latencyMs / 1000).toFixed(1)}s
                            </span>
                          )}
                          {result.meta?.savedToDb && (
                            <span className="tele-tag tele-tag-emerald">
                              <CheckCircle2 size={11} />
                              Saved
                            </span>
                          )}
                        </div>

                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="tactile-ghost"
                            onClick={() => void handleCopy("md")}
                          >
                            {copiedMode === "md" ? (
                              <Check size={12} />
                            ) : (
                              <Copy size={12} />
                            )}
                            <span>
                              {copiedMode === "md" ? "Copied" : "Copy MD"}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="tactile-ghost"
                            onClick={() => void handleCopy("json")}
                          >
                            {copiedMode === "json" ? (
                              <Check size={12} />
                            ) : (
                              <Code2 size={12} />
                            )}
                            <span>
                              {copiedMode === "json" ? "Copied" : "Copy JSON"}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Recommendation */}
                      <div className="verdict-chassis">
                        <div className="verdict-eyebrow">
                          <span className="led-pip led-pip-cyan" />
                          <span>RECOMMENDED CHOICE</span>
                        </div>
                        <p className="verdict-headline">
                          {result.recommendation}
                        </p>
                        {result.summary && (
                          <p className="verdict-body">{result.summary}</p>
                        )}
                      </div>

                      {/* Charts: Radar + Confidence Gauge */}
                      <div className="preview-charts-grid">
                        <RadarChart
                          axes={result.perspectives.map((p) => ({
                            name: p.name,
                            value: p.value,
                          }))}
                        />
                        <ConfidenceGauge value={result.confidence} />
                      </div>

                      {/* Criteria Breakdown */}
                      <div className="channels-stack">
                        <div className="field-head" style={{ marginBottom: 0 }}>
                          <span>KEY CRITERIA SCORES</span>
                          <span>OUT OF 100</span>
                        </div>
                        {result.perspectives.map((p, idx) => {
                          const impactClass =
                            p.impact === "High"
                              ? "impact-high"
                              : p.impact === "Low"
                                ? "impact-low"
                                : "impact-medium";
                          return (
                            <div
                              key={`${p.name}-${idx}`}
                              className="channel-row"
                            >
                              <div className="channel-head">
                                <div className="channel-title-grp">
                                  <span className="channel-idx">
                                    0{idx + 1}
                                  </span>
                                  <span className="channel-name">{p.name}</span>
                                </div>
                                <div className="channel-right">
                                  <span
                                    className={`impact-chip ${impactClass}`}
                                  >
                                    {p.impact} Impact
                                  </span>
                                  <span className="channel-pct mono">
                                    {p.value}%
                                  </span>
                                </div>
                              </div>
                              <SegmentedLedBar value={p.value} />
                              {p.rationale && (
                                <p className="channel-rationale">
                                  {p.rationale}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Step-by-Step Reasoning */}
                      {result.reasoning_steps &&
                        result.reasoning_steps.length > 0 && (
                          <div>
                            <div className="field-head">
                              <span>STEP-BY-STEP REASONING</span>
                              <span>{result.reasoning_steps.length} STEPS</span>
                            </div>
                            <ol className="deduction-bus">
                              {result.reasoning_steps.map((nodeText, idx) => (
                                <li key={idx} className="deduction-node">
                                  <span className="deduction-code">
                                    0{idx + 1}
                                  </span>
                                  <span>{nodeText}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}

                      {/* Best Case Against This */}
                      {result.counterargument && (
                        <div className="adversarial-module">
                          <div className="adversarial-hatch">
                            <AlertTriangle size={13} />
                            <span>BEST CASE AGAINST THIS</span>
                          </div>
                          <p className="adversarial-text">
                            {result.counterargument}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </ChassisFrame>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DecisionStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="lab-shell">
          <div className="container-wide" style={{ paddingTop: 48 }}>
            <ChassisFrame code="STUDIO" title="LOADING DECISION STUDIO" accent="cyan">
              <span className="mono" style={{ fontSize: 12, color: "#CBD5E1" }}>
                Loading Decision Studio...
              </span>
            </ChassisFrame>
          </div>
        </div>
      }
    >
      <DecisionStudioContent />
    </Suspense>
  );
}
