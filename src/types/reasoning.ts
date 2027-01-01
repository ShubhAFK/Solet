export type FrameworkId =
  | "balanced"
  | "kantian"
  | "utilitarian"
  | "virtue"
  | "first-principles";

export type ImpactLevel = "High" | "Medium" | "Low";

export interface PerspectiveMetric {
  name: string;
  value: number;
  impact: ImpactLevel;
  rationale?: string;
}

export interface ReasoningMeta {
  model: string;
  latencyMs: number;
  timestamp: string;
  savedToDb: boolean;
  failovers?: number;
}

export interface ReasoningResult {
  recommendation: string;
  summary?: string;
  confidence: number;
  perspectives: PerspectiveMetric[];
  reasoning_steps?: string[];
  counterargument?: string;
  framework: FrameworkId;
  meta?: ReasoningMeta;
}

export interface FrameworkWeight {
  label: string;
  weight: number;
}

export interface FrameworkDefinition {
  id: FrameworkId;
  code: string;
  label: string;
  shortLabel: string;
  coreRule: string;
  goal: string;
  blindSpotGuard: string;
  weights: readonly FrameworkWeight[];
  promptDirective: string;
}

export const LOGICAL_FRAMEWORKS: readonly FrameworkDefinition[] = [
  {
    id: "balanced",
    code: "FW-01",
    label: "Balanced Comparison",
    shortLabel: "Balanced",
    coreRule:
      "Weigh fairness, practical upside, and long-term consequences side by side.",
    goal: "Pick the choice you are least likely to regret in 6 months.",
    blindSpotGuard:
      "Flags short-term wins that quietly damage trust or create bigger problems later.",
    weights: [
      { label: "Practical Logic", weight: 40 },
      { label: "Responsibility", weight: 35 },
      { label: "Long-Term Well-Being", weight: 25 },
    ],
    promptDirective:
      "Balance fairness and duties, overall practical benefit, and long-term integrity into a clear, actionable comparison.",
  },
  {
    id: "kantian",
    code: "FW-02",
    label: "Rules & Fairness (Kantian)",
    shortLabel: "Rules & Fairness",
    coreRule:
      "Only choose an action you would be okay with everyone else doing too.",
    goal: "Protect clear duties, honesty, consent, and respect for people.",
    blindSpotGuard:
      "Stops 'the ends justify the means' excuses that bend important principles.",
    weights: [
      { label: "Honesty & Consent", weight: 45 },
      { label: "Consistency", weight: 35 },
      { label: "Practical Impact", weight: 20 },
    ],
    promptDirective:
      "Evaluate strictly through rules, duties, consent, and fairness: would this choice hold up if everyone followed the same rule?",
  },
  {
    id: "utilitarian",
    code: "FW-03",
    label: "Greatest Good (Utilitarian)",
    shortLabel: "Greatest Good",
    coreRule:
      "Choose the option that creates the most overall benefit and least harm for everyone affected.",
    goal: "Compare likely upside, downside, and hidden ripple effects.",
    blindSpotGuard:
      "Pushes past comfort bias and forces you to count indirect effects on others.",
    weights: [
      { label: "Total Benefit", weight: 45 },
      { label: "Downside Risk", weight: 35 },
      { label: "Opportunity Cost", weight: 20 },
    ],
    promptDirective:
      "Evaluate by comparing likely net benefit, harm, stakeholder impact, and ripple effects over time.",
  },
  {
    id: "virtue",
    code: "FW-04",
    label: "Character & Integrity (Virtue)",
    shortLabel: "Integrity",
    coreRule:
      "Act in a way that builds honesty, courage, fairness, and good judgment over time.",
    goal: "Keep your daily decisions aligned with the person or team you want to be.",
    blindSpotGuard:
      "Catches choices that look fine on paper yet quietly hurt reputation or morale.",
    weights: [
      { label: "Integrity & Trust", weight: 45 },
      { label: "Good Judgment", weight: 35 },
      { label: "Courage", weight: 20 },
    ],
    promptDirective:
      "Evaluate through character and integrity: practical wisdom, honesty, fairness, courage, and long-term trust.",
  },
  {
    id: "first-principles",
    code: "FW-05",
    label: "First Principles",
    shortLabel: "First Principles",
    coreRule:
      "Strip away assumptions, list the real limits, and rebuild the best option from facts.",
    goal: "Separate reversible choices from hard-to-undo risks and spot the main bottleneck.",
    blindSpotGuard:
      "Breaks false either/or traps by finding a safer middle path or staged step.",
    weights: [
      { label: "Safety & Risk", weight: 40 },
      { label: "Easy to Undo", weight: 35 },
      { label: "Speed", weight: 25 },
    ],
    promptDirective:
      "Evaluate from first principles: separate facts from assumptions, compare easy-to-undo vs hard-to-undo risks, find the real bottleneck, and pick the smartest sequence.",
  },
] as const;

export const VALID_FRAMEWORK_IDS = new Set<FrameworkId>(
  LOGICAL_FRAMEWORKS.map((f) => f.id)
);

export function getFrameworkDefinition(id?: string): FrameworkDefinition {
  return (
    LOGICAL_FRAMEWORKS.find((f) => f.id === id) ?? LOGICAL_FRAMEWORKS[0]
  );
}
