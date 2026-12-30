import { NextResponse } from "next/server";
import { getSupabaseClientOrNull } from "@/lib/supabase";
import {
  FrameworkId,
  ImpactLevel,
  PerspectiveMetric,
  ReasoningResult,
  VALID_FRAMEWORK_IDS,
  getFrameworkDefinition,
} from "@/types/reasoning";

const MAX_DILEMMA_LENGTH = 4000;
const MAX_CONSTRAINTS_LENGTH = 1000;

/**
 * Ordered from lowest-latency / highest-availability flash tiers outward so
 * transient 503 capacity spikes on any single model fail over immediately.
 */
const MODEL_CASCADE = [
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
] as const;

const UPSTREAM_TIMEOUT_MS = 9000;
const DB_TIMEOUT_MS = 2500;

interface ReasonRequestBody {
  dilemma?: unknown;
  user_id?: unknown;
  framework?: unknown;
  constraints?: unknown;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiRestPayload {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
}

interface RawModelResponse {
  recommendation?: unknown;
  summary?: unknown;
  confidence?: unknown;
  perspectives?: unknown;
  reasoning_steps?: unknown;
  counterargument?: unknown;
}

function clampScore(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.round(Math.min(99.9, Math.max(0, parsed)) * 10) / 10;
}

function normalizeImpact(value: unknown): ImpactLevel {
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    if (lower === "high") return "High";
    if (lower === "low") return "Low";
    if (lower === "medium") return "Medium";
  }
  return "Medium";
}

function normalizePerspectives(raw: unknown): PerspectiveMetric[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [
      { name: "Logic", value: 92, impact: "High" },
      { name: "Responsibility", value: 88, impact: "High" },
      { name: "Well-being", value: 85, impact: "Medium" },
    ];
  }

  const normalized = raw
    .slice(0, 4)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const name =
        typeof record.name === "string" && record.name.trim()
          ? record.name.trim().slice(0, 48)
          : "Dimension";
      const metric: PerspectiveMetric = {
        name,
        value: Math.round(clampScore(record.value, 85)),
        impact: normalizeImpact(record.impact),
      };
      if (typeof record.rationale === "string" && record.rationale.trim()) {
        metric.rationale = record.rationale.trim().slice(0, 220);
      }
      return metric;
    })
    .filter((entry): entry is PerspectiveMetric => entry !== null);

  return normalized.length > 0
    ? normalized
    : [
        { name: "Logic", value: 92, impact: "High" },
        { name: "Responsibility", value: 88, impact: "High" },
        { name: "Well-being", value: 85, impact: "Medium" },
      ];
}

function normalizeSteps(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const steps = raw
    .filter(
      (step): step is string =>
        typeof step === "string" && step.trim().length > 0
    )
    .map((step) => step.trim().slice(0, 280))
    .slice(0, 5);
  return steps.length > 0 ? steps : undefined;
}

function extractAnswerText(payload: GeminiRestPayload): string {
  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const nonThoughtText = parts
    .filter((p) => !p.thought && typeof p.text === "string" && p.text.trim())
    .map((p) => p.text!.trim())
    .join("\n");

  if (nonThoughtText) return nonThoughtText;

  return parts
    .filter((p) => typeof p.text === "string" && p.text.trim())
    .map((p) => p.text!.trim())
    .join("\n");
}

async function callGeminiModel(
  model: string,
  apiKey: string,
  systemInstruction: string,
  userPrompt: string,
  timeoutMs: number
): Promise<{ ok: boolean; status: number; data?: GeminiRestPayload }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.35,
          },
        }),
      }
    );

    if (!res.ok) {
      return { ok: false, status: res.status };
    }

    const data = (await res.json()) as GeminiRestPayload;
    return { ok: true, status: res.status, data };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return { ok: false, status: isAbort ? 504 : 502 };
  } finally {
    clearTimeout(timer);
  }
}

async function persistDilemmaWithTimeout(record: {
  dilemma: string;
  recommendation: string;
  confidence: number;
  perspectives: PerspectiveMetric[];
  user_id: string | null;
}): Promise<boolean> {
  const supabase = getSupabaseClientOrNull();
  if (!supabase) return false;

  try {
    const insertPromise = supabase
      .from("dilemmas")
      .insert([record])
      .then(({ error }) => {
        if (error) {
          console.error("SOLET DB Save Error:", error.message);
          return false;
        }
        return true;
      });

    const timeoutPromise = new Promise<boolean>((resolve) =>
      setTimeout(() => resolve(false), DB_TIMEOUT_MS)
    );

    return await Promise.race([insertPromise, timeoutPromise]);
  } catch (e) {
    console.error("SOLET DB Exception:", (e as Error).message);
    return false;
  }
}

export async function POST(req: Request) {
  const startedAt = Date.now();

  try {
    let body: ReasonRequestBody;
    try {
      body = (await req.json()) as ReasonRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const dilemma =
      typeof body.dilemma === "string" ? body.dilemma.trim() : "";
    if (!dilemma) {
      return NextResponse.json(
        { error: "A non-empty dilemma description is required." },
        { status: 400 }
      );
    }
    if (dilemma.length > MAX_DILEMMA_LENGTH) {
      return NextResponse.json(
        { error: `Dilemma exceeds ${MAX_DILEMMA_LENGTH} character limit.` },
        { status: 400 }
      );
    }

    const constraints =
      typeof body.constraints === "string"
        ? body.constraints.trim().slice(0, MAX_CONSTRAINTS_LENGTH)
        : "";
    const userId =
      typeof body.user_id === "string" && body.user_id.trim()
        ? body.user_id.trim()
        : null;

    const rawFramework =
      typeof body.framework === "string" ? body.framework.trim() : "balanced";
    const frameworkId: FrameworkId = VALID_FRAMEWORK_IDS.has(
      rawFramework as FrameworkId
    )
      ? (rawFramework as FrameworkId)
      : "balanced";
    const frameworkDef = getFrameworkDefinition(frameworkId);

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      console.error("SOLET API: GEMINI_API_KEY is missing from environment.");
      return NextResponse.json(
        { error: "Server inference key is not configured." },
        { status: 500 }
      );
    }

    const constraintsBlock = constraints
      ? `\nExtra context from user:\n"${constraints}"\n`
      : "";

    const systemInstruction = `
You are SOLET, a clear and decisive everyday decision assistant.

Strict rules you MUST follow:
1. PICK ONE OPTION: For any "A or B" / "should I do A or B" question, the "recommendation" headline MUST commit to and name EXACTLY ONE option in one short, direct sentence (for example: "Start with JavaScript." or "Go with Option B."). NEVER hedge, NEVER say "It depends", NEVER say "Do both", and NEVER write "Choose A if..., or B if..." in the recommendation.
2. UNCLEAR GOAL: If the user's goal is unclear, state ONE simple assumption in "summary" (for example: "Assuming your main goal is...") and still commit to ONE option in "recommendation".
3. ALWAYS ADD FLIP CONDITION: End "summary" with a clear sentence starting with "Choose the other if ..." that says when the other option makes more sense.
4. ONLY USE USER FACTS: Base your answer strictly on what the user wrote. NEVER invent fake details, numbers, budgets, waitlists, deadlines, or scenarios the user did not mention.
5. PLAIN WORDS ONLY: Write in simple, everyday English (grade 8-10). Avoid stiff jargon and never use words like synthesis, vector, axiom, telemetry, adversarial, steelman, p99, or latency.
6. JSON ONLY: Return ONLY a valid JSON object matching the schema below, with no extra text.

Required JSON schema:
{
  "recommendation": "One short, direct sentence naming EXACTLY ONE chosen option.",
  "summary": "1-2 plain sentences explaining why (stating one simple assumption if the goal is unclear), followed by: Choose the other if ...",
  "confidence": 78.5,
  "perspectives": [
    {
      "name": "Short plain-English factor (1-3 words)",
      "value": 82,
      "impact": "High",
      "rationale": "One short plain sentence explaining this score."
    },
    {
      "name": "Second relevant factor",
      "value": 74,
      "impact": "Medium",
      "rationale": "One short plain sentence explaining this score."
    },
    {
      "name": "Third relevant factor",
      "value": 68,
      "impact": "Medium",
      "rationale": "One short plain sentence explaining this score."
    }
  ],
  "reasoning_steps": [
    "Step 1 in plain English.",
    "Step 2 in plain English.",
    "Step 3 in plain English."
  ],
  "counterargument": "One candid plain-English sentence giving the strongest case for picking the other option."
}

Scoring rules:
- "confidence" must be an honest number between 55.0 and 95.0 (use lower scores like 60-78 for close calls and higher scores only when one choice is clearly stronger).
- "perspectives" must contain exactly 3 relevant plain-English criteria (0-100 integer values; "impact" strictly "High", "Medium", or "Low").
`.trim();

    const userPrompt = `
Framework: ${frameworkDef.label}
Framework rule: ${frameworkDef.promptDirective}

User's question:
"${dilemma}"
${constraintsBlock}`.trim();

    let restData: GeminiRestPayload | null = null;
    let activeModel: string = MODEL_CASCADE[0];
    let lastStatus = 502;
    let failovers = 0;

    // Pass 1: Immediately cascade across all models on transient errors/timeouts
    for (let i = 0; i < MODEL_CASCADE.length; i++) {
      const model = MODEL_CASCADE[i];
      activeModel = model;
      const attempt = await callGeminiModel(
        model,
        apiKey,
        systemInstruction,
        userPrompt,
        UPSTREAM_TIMEOUT_MS
      );

      if (attempt.ok && attempt.data) {
        restData = attempt.data;
        break;
      }

      lastStatus = attempt.status;
      // Auth/permission/bad-request errors won't recover on other models
      if (attempt.status === 400 || attempt.status === 401 || attempt.status === 403) {
        break;
      }

      failovers++;
    }

    // Pass 2: One fast retry on the highest-availability model if all were transiently busy
    if (!restData && [429, 500, 503, 504].includes(lastStatus)) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      activeModel = MODEL_CASCADE[0];
      const retry = await callGeminiModel(
        activeModel,
        apiKey,
        systemInstruction,
        userPrompt,
        UPSTREAM_TIMEOUT_MS
      );
      if (retry.ok && retry.data) {
        restData = retry.data;
      } else {
        lastStatus = retry.status;
      }
    }

    if (!restData) {
      console.error(
        `SOLET API: Upstream Gemini cascade failed (lastStatus=${lastStatus}, failovers=${failovers}).`
      );
      const userMessage =
        lastStatus === 401 || lastStatus === 403
          ? "Gemini API key was rejected by upstream. Verify GEMINI_API_KEY in .env.local."
          : lastStatus === 429
            ? "Upstream Gemini rate limit reached. Please retry in a few seconds."
            : "Upstream reasoning engine is temporarily overloaded. Please retry.";
      return NextResponse.json({ error: userMessage }, { status: 502 });
    }

    const text = extractAnswerText(restData);
    if (!text) {
      throw new Error("Empty payload returned from Gemini REST API");
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No valid JSON object found in AI response");
    }

    const raw = JSON.parse(jsonMatch[0]) as RawModelResponse;
    const recommendation =
      typeof raw.recommendation === "string" && raw.recommendation.trim()
        ? raw.recommendation.trim()
        : "";

    if (!recommendation) {
      throw new Error("Model output missing recommendation field");
    }

    const perspectives = normalizePerspectives(raw.perspectives);
    const confidence = clampScore(raw.confidence, 91.5);
    const summary =
      typeof raw.summary === "string" && raw.summary.trim()
        ? raw.summary.trim()
        : undefined;
    const counterargument =
      typeof raw.counterargument === "string" && raw.counterargument.trim()
        ? raw.counterargument.trim()
        : undefined;
    const reasoning_steps = normalizeSteps(raw.reasoning_steps);

    const savedToDb = await persistDilemmaWithTimeout({
      dilemma,
      recommendation,
      confidence,
      perspectives,
      user_id: userId,
    });

    const payload: ReasoningResult = {
      recommendation,
      summary,
      confidence,
      perspectives,
      reasoning_steps,
      counterargument,
      framework: frameworkId,
      meta: {
        model: activeModel,
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
        savedToDb,
        failovers,
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("SOLET Reasoning Error:", (error as Error).message);
    return NextResponse.json(
      { error: "Failed to process logical synthesis." },
      { status: 500 }
    );
  }
}
