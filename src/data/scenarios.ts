import type { FrameworkId } from "@/types/reasoning";

export interface ScenarioAxis {
  name: string;
  optionA: number;
  optionB: number;
}

export interface ExampleScenario {
  id: string;
  shortcut: "1" | "2" | "3";
  tabLabel: string;
  frameworkId: FrameworkId;
  frameworkLabel: string;
  question: string;
  optionALabel: string;
  optionBLabel: string;
  recommendedOption: "A" | "B";
  verdictTitle: string;
  verdictReason: string;
  counterargument: string;
  confidence: number;
  axes: readonly ScenarioAxis[];
}

/**
 * Curated example scenarios displayed in the landing page preview card.
 * Clearly labeled as examples in the UI.
 */
export const EXAMPLE_SCENARIOS: readonly ExampleScenario[] = [
  {
    id: "product-launch",
    shortcut: "1",
    tabLabel: "Product Launch",
    frameworkId: "first-principles",
    frameworkLabel: "First Principles",
    question:
      "Should we launch our new feature right before Friday's demo, or wait 3 days to finish stress-testing it?",
    optionALabel: "Launch Friday",
    optionBLabel: "Wait 3 Days",
    recommendedOption: "B",
    verdictTitle: "Wait 3 Days (Option B)",
    verdictReason:
      "Protects stability and keeps changes easy to undo if something breaks.",
    counterargument:
      "Demo-day attention is hard to get back. Rolling the feature out behind a flag to 5% of users could give you momentum without putting everyone at risk.",
    confidence: 92.4,
    axes: [
      { name: "Safety", optionA: 42, optionB: 94 },
      { name: "Easy to Undo", optionA: 38, optionB: 88 },
      { name: "Speed", optionA: 91, optionB: 64 },
    ],
  },
  {
    id: "team-policy",
    shortcut: "2",
    tabLabel: "Team Policy",
    frameworkId: "kantian",
    frameworkLabel: "Rules & Fairness",
    question:
      "Should we tell customers when an AI answers their support ticket, or keep it unlabeled so fewer people ask for a human?",
    optionALabel: "Keep Unlabeled",
    optionBLabel: "Label Clearly",
    recommendedOption: "B",
    verdictTitle: "Label Clearly (Option B)",
    verdictReason:
      "Honest disclosure builds lasting trust and avoids backlash if customers find out.",
    counterargument:
      "A blunt AI label can make some users distrust good answers. Showing a clear 'Talk to a person' button alongside fast replies reduces that friction.",
    confidence: 94.8,
    axes: [
      { name: "Fairness", optionA: 31, optionB: 95 },
      { name: "Trust", optionA: 36, optionB: 92 },
      { name: "Speed", optionA: 88, optionB: 74 },
    ],
  },
  {
    id: "budget-split",
    shortcut: "3",
    tabLabel: "Budget Split",
    frameworkId: "utilitarian",
    frameworkLabel: "Greatest Good",
    question:
      "Should we spend this month fixing slow screens for all users, or building one custom feature for two big clients?",
    optionALabel: "Custom Feature",
    optionBLabel: "Fix Core Speed",
    recommendedOption: "B",
    verdictTitle: "Fix Core Speed (Option B)",
    verdictReason:
      "Fixing slowdowns helps every customer right away and keeps cancellations low.",
    counterargument:
      "Closing two big accounts could pay for an extra engineer next quarter. A 70/30 split—core fixes plus a simple prototype—can protect both goals.",
    confidence: 89.5,
    axes: [
      { name: "User Benefit", optionA: 48, optionB: 91 },
      { name: "Safety", optionA: 52, optionB: 86 },
      { name: "Quick Revenue", optionA: 90, optionB: 58 },
    ],
  },
] as const;

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Write Your Choices",
    description:
      "Describe the decision in plain English and add any real-world limits like budget, time, or people involved.",
    detail: "Up to 4,000 characters",
  },
  {
    step: "02",
    title: "Pick a Framework",
    description:
      "Choose one of 5 structured reasoning frameworks—from Balanced Comparison to Rules & Fairness or First Principles.",
    detail: "5 built-in frameworks",
  },
  {
    step: "03",
    title: "Compare & Score",
    description:
      "Our server calls Google Gemini with automatic model fallback and returns a structured score across three key criteria.",
    detail: "Server-side API key",
  },
  {
    step: "04",
    title: "Check the Blind Spot",
    description:
      "Review the recommendation, step-by-step logic, and the best case against it—then copy as Markdown or JSON.",
    detail: "Export to MD / JSON",
  },
] as const;
