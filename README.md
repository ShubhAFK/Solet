# SOLET

An AI decision assistant that compares tough choices, scores key trade-offs, and shows the strongest case against its own pick.

**Live demo:** [https://soletai.netlify.app](https://soletai.netlify.app)

<table><tr><td><img src="screenshots/hero.png" alt="SOLET home page and interactive decision preview" width="700"></td></tr></table>

## What It Does

SOLET helps you think through two-option or open-ended decisions in plain language. You enter a question (and optional context like deadlines or team size), choose a reasoning framework, and the app returns a single clear recommendation instead of hedging with "it depends."

### Key Features

- **Single decisive pick:** Commits to one option in the headline, states an assumption when the goal is unclear, and adds a `"Choose the other if ..."` flip condition.
- **Five reasoning frameworks:** Switch between Balanced Comparison, Rules & Fairness (Kantian), Greatest Good (Utilitarian), Character & Integrity (Virtue), and First Principles.
- **Trade-off visuals:** Displays a 3-axis SVG radar chart, a confidence arc gauge, and 20-cell score bars for each criterion.
- **Best case against this:** Every run includes a short counterargument explaining when the other choice could be better.
- **Export & session history:** Copy any result as Markdown or JSON, and revisit up to 8 recent runs saved in browser `sessionStorage`.
- **No sign-up required:** Decision Studio (`/lab`) works without an account. Optional Google sign-in via Supabase is also supported.
- **Keyboard shortcuts:** Press `Enter` in Decision Studio to run (`Shift+Enter` for a new line), `1`/`2`/`3` on the home page to switch example scenarios, and `Ctrl+K` / `Cmd+K` to open the quick launcher.

## The Five Reasoning Frameworks

Each framework injects a specific evaluation instruction from [`src/types/reasoning.ts`](src/types/reasoning.ts) into `/api/reason`:

| Framework | ID | Actual Prompt Instruction |
| :--- | :--- | :--- |
| **Balanced Comparison** | `balanced` | Balance fairness and duties, overall practical benefit, and long-term integrity into a clear, actionable comparison. |
| **Rules & Fairness (Kantian)** | `kantian` | Evaluate strictly through rules, duties, consent, and fairness: would this choice hold up if everyone followed the same rule? |
| **Greatest Good (Utilitarian)** | `utilitarian` | Evaluate by comparing likely net benefit, harm, stakeholder impact, and ripple effects over time. |
| **Character & Integrity (Virtue)** | `virtue` | Evaluate through character and integrity: practical wisdom, honesty, fairness, courage, and long-term trust. |
| **First Principles** | `first-principles` | Evaluate from first principles: separate facts from assumptions, compare easy-to-undo vs hard-to-undo risks, find the real bottleneck, and pick the smartest sequence. |

## Live Example

The output below was generated directly from `POST https://soletai.netlify.app/api/reason` (`model: gemini-3.1-flash-lite`):

- **Question:** Should we launch our new feature right before Friday's demo, or wait 3 days to finish stress-testing it?
- **Context:** Demo is in front of early customers; 3 engineers on call.
- **Framework:** First Principles (`first-principles`)

**Verdict:** Wait 3 days to finish stress-testing the feature.

**Summary:** Assuming your primary goal is to maintain trust with early customers, avoiding a potential crash during the demo is the safest path. Choose the other if your demo is purely about showing off a rough prototype rather than a stable product.

**Confidence (model estimate):** `85%`

**Criteria Scores:**
- **Customer trust:** `90%` (High impact) — Early customers are more likely to stay if the product works reliably during the first look.
- **Technical risk:** `85%` (High impact) — Launching untested code right before a high-stakes event creates an unnecessary risk of failure.
- **Team stress:** `70%` (Medium impact) — Having engineers on call is a safety net, but preventing the problem is better than fixing it under pressure.

**Step-by-step reasoning:**
1. Identify that the demo is a high-stakes event with early customers.
2. Recognize that a crash during the demo is a hard-to-undo mistake for your reputation.
3. Determine that the bottleneck is the lack of stress-testing, which can be resolved by waiting three days.

**Best case against this:** Launching now allows you to get immediate feedback from real users during the demo, which might be more valuable than a perfect technical performance.

## More Screenshots

Decision Studio input panel:

<table><tr><td><img src="screenshots/input.png" alt="SOLET Decision Studio input panel" width="700"></td></tr></table>

Decision breakdown with recommendation, radar chart, confidence gauge, and counterargument:

<table><tr><td><img src="screenshots/result.png" alt="SOLET Decision Studio result breakdown" width="700"></td></tr></table>

Inspectable reasoning frameworks:

<table><tr><td><img src="screenshots/frameworks.png" alt="SOLET five reasoning frameworks section" width="700"></td></tr></table>

How SOLET works step by step:

<table><tr><td><img src="screenshots/how-it-works.png" alt="SOLET How It Works section" width="700"></td></tr></table>

## How It Works

1. The browser submits `{ dilemma, constraints, framework, user_id }` to `POST /api/reason` (`src/app/api/reason/route.ts`).
2. The route validates input limits (`4,000` characters for the question, `1,000` for context) and sends a structured `systemInstruction` plus the user's question to the Google Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`) with `responseMimeType: "application/json"` and `temperature: 0.35`.
3. `GEMINI_API_KEY` is read only on the server and sent via the `x-goog-api-key` header.
4. **Model fallback order (`MODEL_CASCADE`):**
   1. `gemini-3.1-flash-lite`
   2. `gemini-2.5-flash`
   3. `gemini-3.5-flash-lite`
   4. `gemini-3.5-flash`

   Each model call has a `9s` timeout. On transient errors (`429`, `500`, `503`) or timeouts (`504`), the server moves immediately to the next model. If all four fail transiently, it waits `600ms` and retries `gemini-3.1-flash-lite` once. On `400`, `401`, or `403`, it stops immediately.
5. The server extracts and normalizes the JSON response and, if Supabase is configured, attempts to insert `{ dilemma, recommendation, confidence, perspectives, user_id }` into the `dilemmas` table with a `2.5s` timeout so database issues do not block the response.

### Tech Stack

- **Framework:** Next.js `16.2.4` (App Router), React `19.2.4`, TypeScript `5`
- **Styling & Animation:** Custom CSS (`src/app/globals.css`), custom SVG charts (`RadarChart`, `ConfidenceGauge`), Framer Motion `12.38.0`, Lucide React `1.8.0`
- **AI:** Google Gemini REST API (`v1beta`)
- **Auth & Optional Storage:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with PKCE Google OAuth handled at `/auth/callback`

## Local Setup

### Prerequisites

- Node.js 20+ and npm
- A Google Gemini API key
- *(Optional)* A Supabase project with Google OAuth enabled if you want sign-in and database saves

### Steps

```bash
git clone https://github.com/ShubhAFK/Solet.git
cd Solet
npm install
```

Copy `.env.example` to `.env.local` and fill in your values:

```env
GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

- `GEMINI_API_KEY` is required for `/api/reason` and is used on the server only.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are optional; Decision Studio works without them.

Start the local dev server:

```bash
npm run dev
```

Open `http://localhost:3000` (landing page) or `http://localhost:3000/lab` (Decision Studio).

### Available Scripts

```bash
npm run dev        # Start development server
npm run typecheck  # Run TypeScript check (tsc --noEmit)
npm run lint       # Run ESLint
npm run build      # Create production build
npm start          # Serve production build
```

## Limitations

- **AI output can be wrong:** Recommendations, trade-offs, and counterarguments are generated by a language model and may miss important context. Treat results as a structured second opinion, not final advice.
- **Confidence is not a measured probability:** The confidence percentage is the model's own self-reported estimate (prompted between `55` and `95`, clamped to `0–99.9`), not a statistically calibrated accuracy score.
- **Landing page preview is hardcoded:** The three preset tabs on the home page (`Product Launch`, `Team Policy`, `Budget Split`) are illustrative examples stored in `src/data/scenarios.ts`, not live AI calls. Use the **Try Your Own** tab or `/lab` to run a live query.
- **Database storage when Supabase is configured:** When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured, submitted questions and results (recommendation, confidence, criteria scores, and optional `user_id`) are saved to the Supabase `dilemmas` table.
- **Local history is temporary:** Recent decisions in Decision Studio are saved in browser `sessionStorage` (up to 8 entries) and clear when the browser tab is closed.

## Author

Shubh S.

## License

MIT — see [`LICENSE`](./LICENSE).
