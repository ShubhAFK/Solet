"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { LOGICAL_FRAMEWORKS, type FrameworkId } from "@/types/reasoning";

interface QuickLauncherModalProps {
  open: boolean;
  onClose: () => void;
}

export function QuickLauncherModal({ open, onClose }: QuickLauncherModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState("");
  const [framework, setFramework] = useState<FrameworkId>("balanced");

  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set("q", trimmed);
    params.set("framework", framework);
    onClose();
    router.push(`/lab?${params.toString()}`);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-launcher-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="mono modal-kicker">QUICK DECISION LAUNCHER</span>
            <h2 id="quick-launcher-title" className="modal-title">
              Test a Decision in Decision Studio
            </h2>
          </div>
          <button
            type="button"
            className="tactile-ghost"
            onClick={onClose}
            aria-label="Close quick launcher"
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label htmlFor="quick-question" className="field-head">
            <span>What are you deciding between?</span>
            <span className="keycap">ESC</span>
          </label>
          <textarea
            id="quick-question"
            ref={inputRef}
            rows={3}
            className="terminal-textarea"
            style={{ minHeight: 100 }}
            placeholder="Example: Should we hire a full-time designer now or work with a contractor for 3 months?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
          />

          <div className="field-head" style={{ marginTop: 14 }}>
            <span>Framework</span>
          </div>
          <div className="modal-fw-row">
            {LOGICAL_FRAMEWORKS.map((fw) => (
              <button
                key={fw.id}
                type="button"
                className={`console-switch ${framework === fw.id ? "active" : ""}`}
                onClick={() => setFramework(fw.id)}
              >
                <span>{fw.shortLabel}</span>
              </button>
            ))}
          </div>

          <div className="modal-actions">
            <button type="button" className="tactile-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-cyan-solid">
              <span>Open in Decision Studio</span>
              <ArrowRight size={15} className="btn-arrow" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
